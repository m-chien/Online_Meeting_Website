package com.meetspace.be.mail.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class EmailService {

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Async
    public void sendMeetingInvitation(
            final String toEmail,
            final String meetingTitle,
            final String meetingCode,
            final String joinUrl,
            final String hostName
    ) {
        final String subject = "Lời mời tham gia cuộc họp: " + meetingTitle;
        final String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E5E9EE; border-radius: 12px; background-color: #ffffff;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2 style="color: #263345; margin: 0;">MeetSpace Video Conference</h2>
                    <p style="color: #7B8795; font-size: 14px;">Nền tảng họp trực tuyến thế hệ mới</p>
                </div>
                <div style="background-color: #F8FAFC; padding: 18px; border-radius: 8px; margin-bottom: 20px;">
                    <p style="margin: 0 0 10px 0; color: #263345;">Xin chào,</p>
                    <p style="margin: 0; color: #263345;"><strong>%s</strong> trân trọng mời bạn tham gia cuộc họp:</p>
                    <h3 style="color: #293B52; margin: 10px 0;">%s</h3>
                    <p style="margin: 5px 0; color: #7B8795; font-size: 13px;">Mã phòng họp: <strong style="color: #263345;">%s</strong></p>
                </div>
                <div style="text-align: center; margin-bottom: 25px;">
                    <a href="%s" style="display: inline-block; padding: 12px 28px; background-color: #263345; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 14px;">
                        Tham gia cuộc họp ngay
                    </a>
                </div>
                <p style="color: #7B8795; font-size: 12px; line-height: 1.5; border-top: 1px solid #E5E9EE; padding-top: 15px;">
                    Hoặc truy cập theo đường link sau:<br/>
                    <a href="%s" style="color: #739B85;">%s</a>
                </p>
            </div>
            """.formatted(hostName, meetingTitle, meetingCode, joinUrl, joinUrl, joinUrl);

        sendHtmlEmail(toEmail, subject, htmlContent);
    }

    @Async
    public void sendPasswordReset(
            final String toEmail,
            final String resetToken,
            final String resetUrl
    ) {
        final String subject = "Yêu cầu đặt lại mật khẩu MeetSpace";
        final String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E5E9EE; border-radius: 12px;">
                <h2 style="color: #263345;">Đặt lại mật khẩu</h2>
                <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản MeetSpace của bạn.</p>
                <div style="text-align: center; margin: 25px 0;">
                    <a href="%s" style="padding: 12px 24px; background-color: #D77F7F; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: bold;">
                        Đặt lại mật khẩu của bạn
                    </a>
                </div>
                <p style="color: #7B8795; font-size: 12px;">Mã xác nhận của bạn là: <strong>%s</strong> (Có hiệu lực trong 15 phút).</p>
            </div>
            """.formatted(resetUrl, resetToken);

        sendHtmlEmail(toEmail, subject, htmlContent);
    }

    private void sendHtmlEmail(final String toEmail, final String subject, final String htmlContent) {
        if (mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            log.info("[SMTP DEV SIMULATOR] Email sent to: {}\nSubject: {}\nContent preview:\n{}",
                    toEmail, subject, htmlContent.substring(0, Math.min(200, htmlContent.length())) + "...");
            return;
        }

        try {
            final MimeMessage message = mailSender.createMimeMessage();
            final MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailUsername);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Real SMTP Email successfully sent to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send real SMTP email to {}: {}", toEmail, e.getMessage());
        }
    }
}

