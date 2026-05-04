package org.diplom.backend.orders;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.diplom.backend.payouts.ProducerBalanceService;
import org.diplom.backend.transactions.LedgerService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrdersService {
    private static final String LICENSE_TYPE_EXCLUSIVE = "EXCLUSIVE";
    private static final String TRACK_LIFECYCLE_HIDDEN = "HIDDEN";

    private final OrderRepository repository;
    private final JdbcTemplate jdbcTemplate;
    private final LedgerService ledgerService;
    private final ProducerBalanceService producerBalanceService;
    private final BigDecimal producerCommissionRate;

    public OrdersService(
        OrderRepository repository,
        JdbcTemplate jdbcTemplate,
        LedgerService ledgerService,
        ProducerBalanceService producerBalanceService,
        @Value("${orders.checkout.producer-commission-rate:0.15}") BigDecimal producerCommissionRate
    ) {
        this.repository = repository;
        this.jdbcTemplate = jdbcTemplate;
        this.ledgerService = ledgerService;
        this.producerBalanceService = producerBalanceService;
        this.producerCommissionRate = producerCommissionRate;
    }

    @Transactional
    public OrderDto checkout(CheckoutRequest request) {
        List<CheckoutItemRequest> items = request.items() == null ? List.of() : request.items();
        if (items.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Checkout items are required");
        }
        BigDecimal calculatedTotal = items.stream()
            .map(CheckoutItemRequest::price)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (request.total() == null || calculatedTotal.compareTo(request.total()) != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Checkout total does not match items");
        }
        BigDecimal buyerAvailableBalance = resolveAvailableBalance(request.buyerId());
        if (buyerAvailableBalance.compareTo(request.total()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient buyer balance");
        }

        items.forEach(this::validateCheckoutItem);

        OrderEntity e = new OrderEntity();
        e.id = UUID.randomUUID().toString();
        e.buyerId = request.buyerId();
        e.total = request.total();
        e.createdAt = OffsetDateTime.now();
        e.status = "COMPLETED";
        repository.save(e);

        ledgerService.checkoutDebit(request.buyerId(), request.total(), e.id, "Checkout payment");

        for (CheckoutItemRequest item : items) {
            String producerId = resolveProducerId(item.trackId());
            BigDecimal producerPayout = item.price()
                .multiply(BigDecimal.ONE.subtract(producerCommissionRate))
                .setScale(2, RoundingMode.HALF_UP);

            jdbcTemplate.update(
                """
                insert into licenses (
                    id, order_id, buyer_id, track_id, license_type, price, issued_at,
                    buyer_display_name, producer_display_name, track_title, rights_text
                ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                UUID.randomUUID().toString(),
                e.id,
                request.buyerId(),
                item.trackId(),
                item.licenseType(),
                item.price(),
                e.createdAt,
                request.buyerDisplayName(),
                item.producerDisplayName(),
                item.trackTitle(),
                String.join("\n", item.rights() == null ? List.of() : item.rights())
            );

            ledgerService.checkoutCredit(producerId, producerPayout, e.id, "Checkout revenue");
            producerBalanceService.creditRevenue(producerId, producerPayout);

            if (LICENSE_TYPE_EXCLUSIVE.equalsIgnoreCase(item.licenseType())) {
                jdbcTemplate.update(
                    "update tracks set lifecycle_status = ? where id = ?",
                    TRACK_LIFECYCLE_HIDDEN,
                    item.trackId()
                );
            }
        }

        return new OrderDto(e.id, e.buyerId, e.total, e.createdAt.toString(), e.status);
    }

    public List<OrderDto> byBuyer(String buyerId) {
        return repository.findByBuyerIdOrderByCreatedAtDesc(buyerId).stream()
            .map(o -> new OrderDto(o.id, o.buyerId, o.total, o.createdAt.toString(), o.status))
            .toList();
    }

    private BigDecimal resolveAvailableBalance(String buyerId) {
        BigDecimal resolved = jdbcTemplate.queryForObject(
            """
            select coalesce(sum(
                case when direction = 'CREDIT' then amount
                     when direction = 'DEBIT' then -amount
                     else 0
                end
            ), 0)
            from ledger_transactions
            where user_id = ? and status = 'COMPLETED'
            """,
            BigDecimal.class,
            buyerId
        );
        return resolved == null ? BigDecimal.ZERO : resolved;
    }

    private void validateCheckoutItem(CheckoutItemRequest item) {
        String lifecycleStatus;
        try {
            lifecycleStatus = jdbcTemplate.queryForObject(
                "select lifecycle_status from tracks where id = ?",
                String.class,
                item.trackId()
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Track not found: " + item.trackId());
        }

        if ("ARCHIVED".equalsIgnoreCase(lifecycleStatus) || TRACK_LIFECYCLE_HIDDEN.equalsIgnoreCase(lifecycleStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Track is not available for checkout: " + item.trackId());
        }

        Long exclusiveLicenses = jdbcTemplate.queryForObject(
            """
            select count(*)
            from licenses
            where track_id = ? and upper(license_type) = ?
            """,
            Long.class,
            item.trackId(),
            LICENSE_TYPE_EXCLUSIVE
        );

        if (exclusiveLicenses != null && exclusiveLicenses > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Exclusive license has already been sold: " + item.trackId());
        }
    }

    private String resolveProducerId(String trackId) {
        String producerId;
        try {
            producerId = jdbcTemplate.queryForObject(
                "select producer_id from tracks where id = ?",
                String.class,
                trackId
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Track not found: " + trackId);
        }
        if (producerId == null || producerId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Track producer is not defined");
        }
        return producerId;
    }
}
