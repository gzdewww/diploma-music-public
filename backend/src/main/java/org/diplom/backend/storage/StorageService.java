package org.diplom.backend.storage;

import org.diplom.backend.vo.FileWrapperVo;

public interface StorageService {
    String upload(FileWrapperVo file);

    FileWrapperVo getFile(String id);
}
