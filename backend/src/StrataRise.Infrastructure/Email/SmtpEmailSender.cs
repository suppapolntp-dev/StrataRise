using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StrataRise.Application.Common.Interfaces;

namespace StrataRise.Infrastructure.Email;

public sealed class SmtpEmailSender : IEmailSender
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<SmtpEmailSender> _logger;

    public SmtpEmailSender(IConfiguration configuration, ILogger<SmtpEmailSender> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<bool> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        var enabled = _configuration.GetValue<bool>("Smtp:Enabled");
        var host = _configuration["Smtp:Host"];
        var fromAddress = _configuration["Smtp:FromAddress"] ?? "no-reply@stratarise.local";
        var fromName = _configuration["Smtp:FromName"] ?? "StrataRise ERP";

        if (!enabled || string.IsNullOrWhiteSpace(host))
        {
            _logger.LogInformation(
                "SMTP disabled or host not configured; skipped email to {To} subject {Subject}",
                message.ToAddress,
                message.Subject);
            return false;
        }

        var port = _configuration.GetValue<int?>("Smtp:Port") ?? 587;
        var username = _configuration["Smtp:Username"];
        var password = _configuration["Smtp:Password"];
        var useSsl = _configuration.GetValue<bool?>("Smtp:UseSsl") ?? true;

        using var mail = new MailMessage
        {
            From = new MailAddress(fromAddress, fromName),
            Subject = message.Subject,
            Body = message.BodyHtml ?? message.BodyText,
            IsBodyHtml = !string.IsNullOrWhiteSpace(message.BodyHtml),
        };
        mail.To.Add(message.ToAddress);

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = useSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
        };

        if (!string.IsNullOrWhiteSpace(username))
        {
            client.Credentials = new NetworkCredential(username, password ?? string.Empty);
        }

        await client.SendMailAsync(mail, cancellationToken);
        _logger.LogInformation("Sent email to {To} subject {Subject}", message.ToAddress, message.Subject);
        return true;
    }
}
