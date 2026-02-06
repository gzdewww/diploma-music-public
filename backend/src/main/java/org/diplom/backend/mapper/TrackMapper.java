package org.diplom.backend.mapper;

import org.diplom.backend.model.Track;
import org.diplom.backend.vo.TrackVo;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring", uses = {GenreSetMapper.class, UserMapper.class})
public interface TrackMapper {
    TrackVo toVo(Track track);

    Track toModel(TrackVo trackVo);
}
