package com.meetspace.be.livekit;

import com.meetspace.be.common.enums.ParticipantRole;
import com.meetspace.be.common.exception.LiveKitNotConfiguredException;
import com.meetspace.be.livekit.config.LiveKitProperties;
import com.meetspace.be.livekit.dto.LiveKitConnectionDetails;
import com.meetspace.be.livekit.service.LiveKitService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LiveKitServiceTest {

    @Test
    @DisplayName("generateConnectionToken: Throws LiveKitNotConfiguredException when properties are empty")
    void generateConnectionToken_NotConfigured() {
        final LiveKitProperties props = new LiveKitProperties();
        props.setUrl("");
        props.setApiKey("");
        props.setApiSecret("");

        final LiveKitService service = new LiveKitService(props);

        assertThatThrownBy(() -> service.generateConnectionToken("meeting-1", "user-1", "Alex Rivera", ParticipantRole.HOST))
                .isInstanceOf(LiveKitNotConfiguredException.class)
                .hasMessageContaining("LiveKit server is not configured");
    }

    @Test
    @DisplayName("generateConnectionToken: Generates valid LiveKit token when properly configured")
    void generateConnectionToken_Configured_Success() {
        final LiveKitProperties props = new LiveKitProperties();
        props.setUrl("https://livekit.meetspace.io");
        props.setApiKey("devkey");
        props.setApiSecret("secret_key_that_is_at_least_32_characters_long_for_hmac");
        props.setTokenTtlSeconds(3600);

        final LiveKitService service = new LiveKitService(props);

        final LiveKitConnectionDetails details = service.generateConnectionToken("meeting-100", "user-42", "Alex Rivera", ParticipantRole.HOST);

        assertThat(details).isNotNull();
        assertThat(details.getProvider()).isEqualTo("LIVEKIT");
        assertThat(details.getServerUrl()).isEqualTo("https://livekit.meetspace.io");
        assertThat(details.getRoomName()).isEqualTo("meeting-meeting-100");
        assertThat(details.getToken()).isNotBlank();
        assertThat(details.getExpiresAt()).isNotNull();
    }
}
