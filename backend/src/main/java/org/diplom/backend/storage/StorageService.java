package org.diplom.backend.storage;

import java.io.InputStream;
import org.diplom.backend.vo.FileWrapperVo;

public interface StorageService {
    String upload(FileWrapperVo file, InputStream inputStream);

    FileWrapperVo getFile(String id);
}
