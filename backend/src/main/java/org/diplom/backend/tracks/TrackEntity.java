package org.diplom.backend.tracks;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "tracks")
public class TrackEntity {

    @Id
    private String id;
    private String title;
    @Column(name = "producer_display_name")
    private String producerDisplayName;
    @Column(name = "producer_id")
    private String producerId;
    private String genres;
    private Integer bpm;
    @Column(name = "music_key")
    private String key;
    private String tags;
    @Column(name = "preview_url")
    private String previewUrl;
    @Column(name = "cover_url")
    private String coverUrl;
    @Column(name = "preview_object_id")
    private String previewObjectId;
    @Column(name = "cover_object_id")
    private String coverObjectId;
    @Column(name = "preview_sha256")
    private String previewSha256;
    @Column(name = "stems_object_id")
    private String stemsObjectId;
    @Column(name = "basic_price")
    private BigDecimal basicPrice;
    @Column(name = "premium_price")
    private BigDecimal premiumPrice;
    @Column(name = "exclusive_price")
    private BigDecimal exclusivePrice;
    @Column(name = "lifecycle_status")
    private String lifecycleStatus;
    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getProducerDisplayName() { return producerDisplayName; }
    public void setProducerDisplayName(String producerDisplayName) { this.producerDisplayName = producerDisplayName; }
    public String getProducerId() { return producerId; }
    public void setProducerId(String producerId) { this.producerId = producerId; }
    public String getGenres() { return genres; }
    public void setGenres(String genres) { this.genres = genres; }
    public Integer getBpm() { return bpm; }
    public void setBpm(Integer bpm) { this.bpm = bpm; }
    public String getKey() { return key; }
    public void setKey(String key) { this.key = key; }
    public String getTags() { return tags; }
    public void setTags(String tags) { this.tags = tags; }
    public String getPreviewUrl() { return previewUrl; }
    public void setPreviewUrl(String previewUrl) { this.previewUrl = previewUrl; }
    public String getCoverUrl() { return coverUrl; }
    public void setCoverUrl(String coverUrl) { this.coverUrl = coverUrl; }
    public String getPreviewObjectId() { return previewObjectId; }
    public void setPreviewObjectId(String previewObjectId) { this.previewObjectId = previewObjectId; }
    public String getCoverObjectId() { return coverObjectId; }
    public void setCoverObjectId(String coverObjectId) { this.coverObjectId = coverObjectId; }
    public String getPreviewSha256() { return previewSha256; }
    public void setPreviewSha256(String previewSha256) { this.previewSha256 = previewSha256; }
    public String getStemsObjectId() { return stemsObjectId; }
    public void setStemsObjectId(String stemsObjectId) { this.stemsObjectId = stemsObjectId; }
    public BigDecimal getBasicPrice() { return basicPrice; }
    public void setBasicPrice(BigDecimal basicPrice) { this.basicPrice = basicPrice; }
    public BigDecimal getPremiumPrice() { return premiumPrice; }
    public void setPremiumPrice(BigDecimal premiumPrice) { this.premiumPrice = premiumPrice; }
    public BigDecimal getExclusivePrice() { return exclusivePrice; }
    public void setExclusivePrice(BigDecimal exclusivePrice) { this.exclusivePrice = exclusivePrice; }
    public String getLifecycleStatus() { return lifecycleStatus; }
    public void setLifecycleStatus(String lifecycleStatus) { this.lifecycleStatus = lifecycleStatus; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
