package org.diplom.backend.storage;

import io.minio.*;
import lombok.RequiredArgsConstructor;
import org.apache.commons.io.FilenameUtils;
import org.diplom.backend.configuration.StorageProperties;
import org.diplom.backend.util.HttpContentTypes;
import org.diplom.backend.vo.FileWrapperVo;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;

@Service
@RequiredArgsConstructor
public class StorageServiceImpl implements StorageService {
    private final MinioClient minioClient;
    private final StorageProperties storageProperties;


    //todo видимо проблема будет если название файла будет одинаковая. попробовать сначала грузить metainf в postgresql а потом название файла брать как айдишник
    @Override
    public String upload(FileWrapperVo file) {
        try(InputStream inputStream = new ByteArrayInputStream(file.getBytes())) {
            ObjectWriteResponse objectWriteResponse = minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(storageProperties.getBucket())
                            .object(file.getFileName())
                            .contentType(file.getContentType())
                            .stream(inputStream, inputStream.available(), -1)
                            .build());

            return objectWriteResponse.object();
        } catch (IOException e) {
            throw new RuntimeException(e);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    @Override
    public FileWrapperVo getFile(String id) {
        try {
            GetObjectResponse object = minioClient.getObject(
                    GetObjectArgs.builder()
                            .bucket(storageProperties.getBucket())
                            .object(id)
                            .build());

            byte[] bytes = object.readAllBytes(); //todo очень плохо держать все в памяти !!!!

            String extension = FilenameUtils.getExtension(id);
            HttpContentTypes contentTypeByExtension = HttpContentTypes.getContentTypeByExtension(extension);

            return FileWrapperVo.builder()
                    .bytes(bytes)
                    .contentType(contentTypeByExtension.getContentType())
                    .size(bytes.length)
                    .extension(extension)
                    .fileName(id)
            .build();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
