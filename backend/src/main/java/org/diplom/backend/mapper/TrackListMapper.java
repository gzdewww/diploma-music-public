package org.diplom.backend.mapper;

import org.diplom.backend.model.Track;
import org.diplom.backend.vo.TrackVo;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring", uses = {TrackMapper.class})
public interface TrackListMapper {
    List<TrackVo> toVoList(List<Track> trackList);

    List<Track> toModelList(List<TrackVo> trackVoList);
}
