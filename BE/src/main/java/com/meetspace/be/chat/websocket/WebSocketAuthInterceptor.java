package com.meetspace.be.chat.websocket;

import com.meetspace.be.security.jwt.JwtTokenProvider;
import com.meetspace.be.security.service.CustomUserDetailsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtTokenProvider tokenProvider;
    private final CustomUserDetailsService userDetailsService;

    @Override
    public Message<?> preSend(final Message<?> message, final MessageChannel channel) {
        final StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
            final String authHeader = accessor.getFirstNativeHeader("Authorization");
            String token = null;

            if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
                token = authHeader.substring(7);
            } else {
                final String queryToken = accessor.getFirstNativeHeader("token");
                if (StringUtils.hasText(queryToken)) {
                    token = queryToken;
                }
            }

            if (StringUtils.hasText(token) && tokenProvider.validateToken(token)) {
                final String userId = tokenProvider.getUserIdFromToken(token);
                final UserDetails userDetails = userDetailsService.loadUserById(userId);

                final UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        userDetails,
                        null,
                        userDetails.getAuthorities()
                );
                accessor.setUser(auth);
                log.info("WebSocket connection authenticated for user: {}", userDetails.getUsername());
            } else {
                log.debug("WebSocket connection without JWT token (guest mode)");
            }
        }

        return message;
    }
}

