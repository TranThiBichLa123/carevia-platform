package com.carevia.shared.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.MessageSource;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;
import com.carevia.user.entity.Account;
import com.carevia.shared.constant.AccountActionType;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Service for sending emails asynchronously.
 * <p>
 * We use the {@link Async} annotation to send emails asynchronously.
 */
@Service
public class MailService {

    private static final Logger LOG = LoggerFactory.getLogger(MailService.class);

    private static final String USER = "user";

    private static final String BASE_URL = "baseUrl";

    private static final String FRONTEND_URL = "frontendUrl";

    private static final String API_VERSION = "apiVersion";

    @Value("${spring.mail.username:noreply@carevia.local}")
    private String sender;

    @Value("${app.base-url:http://localhost:8081}")
    private String baseUrl;

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${app.api-version:v1}")
    private String apiVersion;

    private final JavaMailSender javaMailSender;

    private final MessageSource messageSource;

    private final SpringTemplateEngine templateEngine;

    // Sửa đoạn này trong MailService.java
    public MailService(
            JavaMailSender javaMailSender, // Tiêm trực tiếp, không dùng ObjectProvider
            MessageSource messageSource,
            SpringTemplateEngine templateEngine) {
        this.javaMailSender = javaMailSender;
        this.messageSource = messageSource;
        this.templateEngine = templateEngine;
    }

    @Async
    public void sendAccountActionEmail(Account account, AccountActionType actionType, String reason) {
        if (account.getEmail() == null) {
            LOG.warn("Cannot send email: account {} has no email", account.getUsername());
            return;
        }

        Locale locale = Locale.forLanguageTag(account.getLangKey());
        Context context = new Context(locale);
        context.setVariable(USER, account);
        context.setVariable(BASE_URL, baseUrl);
        context.setVariable(FRONTEND_URL, frontendUrl);
        context.setVariable("reason", reason != null ? reason : "No reason provided");

        String templateName;
        String subjectKey;

        switch (actionType) {
            case APPROVE -> {
                templateName = "mail/accountApprovedEmail";
                subjectKey = "email.account_approved.title";
            }
            case REJECT -> {
                templateName = "mail/accountRejectedEmail";
                subjectKey = "email.account_rejected.title";
            }
            case SUSPEND -> {
                templateName = "mail/accountSuspendedEmail";
                subjectKey = "email.account_suspended.title";
            }
            case UNLOCK -> {
                templateName = "mail/accountUnlockedEmail";
                subjectKey = "email.account_unlocked.title";
            }
            case DEACTIVATE -> {
                templateName = "mail/accountDeactivatedEmail";
                subjectKey = "email.account_deactivated.title";
            }
            default -> {
                templateName = "mail/accountUnknownEmail";
                subjectKey = "email.account_unknown.title";
            }
        }

        String content = templateEngine.process(templateName, context);
        String subject = messageSource.getMessage(subjectKey, null, locale);

        try {
            sendEmailSync(account.getEmail(), subject, content, false, true);
            LOG.info("Sent {} email to {}", actionType, account.getEmail());
        } catch (Exception e) {
            LOG.error("Failed to send {} email to {}: {}", actionType, account.getEmail(), e.getMessage());
        }
    }

    @Async
    public void sendEmail(String to, String subject, String content, boolean isMultipart, boolean isHtml) {
        sendEmailSync(to, subject, content, isMultipart, isHtml);
    }

    private void sendEmailSync(String to, String subject, String content, boolean isMultipart, boolean isHtml) {
        if (javaMailSender == null) {
            LOG.warn("Mail sender is not configured. Skipping email to '{}' with subject '{}'", to, subject);
            return;
        }

        LOG.debug(
                "Send email[multipart '{}' and html '{}'] to '{}' with subject '{}' and content={}",
                isMultipart,
                isHtml,
                to,
                subject,
                content);

        // Prepare message using a Spring helper
        MimeMessage mimeMessage = javaMailSender.createMimeMessage();
        try {
            MimeMessageHelper message = new MimeMessageHelper(mimeMessage, isMultipart, StandardCharsets.UTF_8.name());
            message.setTo(to);
            message.setFrom(sender);
            message.setSubject(subject);
            message.setText(content, isHtml);
            javaMailSender.send(mimeMessage);
            LOG.debug("Sent email to User '{}'", to);
        } catch (MailException | MessagingException e) {
            LOG.warn("Email could not be sent to user '{}'", to, e);
        }
    }

    @Async
    public void sendEmailFromTemplate(Account account, String templateName, String titleKey, String token) {
        sendEmailFromTemplateSync(account, templateName, titleKey, token);
    }

    private void sendEmailFromTemplateSync(Account account, String templateName, String titleKey, String token) {
        if (account.getEmail() == null) {
            LOG.debug("Email doesn't exist for user '{}'", account.getUsername());
            return;
        }

        // KHẮC PHỤC TẠI ĐÂY: Nếu langKey null thì mặc định dùng "vi" hoặc "en"
        String langKey = (account.getLangKey() != null) ? account.getLangKey() : "vi";
        Locale locale = Locale.forLanguageTag(langKey);

        Context context = new Context(locale);
        context.setVariable(USER, account);
        context.setVariable(BASE_URL, baseUrl);
        context.setVariable(FRONTEND_URL, frontendUrl);
        context.setVariable(API_VERSION, apiVersion);
        context.setVariable("token", token);

        try {
            String content = templateEngine.process(templateName, context);
            // Kiểm tra titleKey có tồn tại trong messages.properties không
            String subject;
            try {
                subject = messageSource.getMessage(titleKey, null, locale);
            } catch (Exception e) {
                subject = "Carevia Notification"; // Giá trị mặc định nếu thiếu key
            }

            sendEmailSync(account.getEmail(), subject, content, false, true);
        } catch (Exception e) {
            LOG.error("Lỗi khi xử lý template: {}", e.getMessage());
        }
    }

    @Async
    public void sendActivationEmail(Account user, String token) {
        LOG.debug("Sending activation email to '{}'", user.getEmail());
        sendEmailFromTemplateSync(user, "mail/activationEmail", "email.activation.title", token);
    }

    @Async
    public void sendCreationEmail(Account user, String token) {
        LOG.debug("Sending creation email to '{}'", user.getEmail());
        sendEmailFromTemplateSync(user, "mail/creationEmail", "email.activation.title", token);
    }

    @Async
    public void sendActivationSuccessEmail(Account user) {
        LOG.debug("Sending activation success email to '{}'", user.getEmail());
        sendEmailFromTemplateSync(user, "mail/activationSuccessEmail", "email.activation.title", "");
    }

    @Async
    public void sendPasswordResetMail(Account user, String token) {
        LOG.debug("Sending password reset email to '{}'", user.getEmail());
        sendEmailFromTemplateSync(user, "mail/passwordResetEmail", "email.reset.title", token);
    }

    // 📩 sendBookingConfirmationEmail: Xác nhận khách đã đặt lịch trải nghiệm sản
    // phẩm thành công.
    // 📩 sendOrderSuccessEmail: Xác nhận khách đã đặt mua thiết bị chăm sóc da
    // thành công.

}
