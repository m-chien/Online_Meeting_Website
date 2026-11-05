package com.meetspace.be.livekit.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "meetspace.livekit")
public class LiveKitProperties {

    private String url = "";
    private String apiKey = "";
    private String apiSecret = "";
    private long tokenTtlSeconds = 86400L;

    public boolean isConfigured() {
        return url != null && !url.isBlank() &&
               apiKey != null && !apiKey.isBlank() &&
               apiSecret != null && !apiSecret.isBlank();
    }
}
