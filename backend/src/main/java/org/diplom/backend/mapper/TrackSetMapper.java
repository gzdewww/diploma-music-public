package org.diplom.backend.mapper;

import org.diplom.backend.model.Track;
import org.diplom.backend.vo.TrackVo;
import org.mapstruct.Mapper;

import java.util.Set;

@Mapper(componentModel = "spring", uses = {TrackMapper.class})
public interface TrackSetMapper {
    Set<TrackVo> toVoSet(Set<Track> trackSet);

    Set<Track> toModelSet(Set<TrackVo> trackVoSet);
}
