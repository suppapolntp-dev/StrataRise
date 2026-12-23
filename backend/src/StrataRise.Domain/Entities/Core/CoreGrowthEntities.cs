using StrataRise.Domain.Common;

namespace StrataRise.Domain.Entities.Core;

public static class GoalStatuses
{
    public const string OnTrack = "ON_TRACK";
    public const string AtRisk = "AT_RISK";
    public const string Behind = "BEHIND";
    public const string Completed = "COMPLETED";
}

public sealed class GoalItem : TenantScopedEntity
{
    private GoalItem() { }

    public Guid OwnerUserId { get; private set; }
    public string CycleCode { get; private set; } = string.Empty;
    public string Level { get; private set; } = "INDIVIDUAL";
    public string Title { get; private set; } = string.Empty;
    public string MetricUnit { get; private set; } = "%";
    public decimal TargetValue { get; private set; }
    public decimal CurrentValue { get; private set; }
    public int ProgressPercent { get; private set; }
    public string Status { get; private set; } = GoalStatuses.OnTrack;
    public string? LastCheckInNote { get; private set; }
    public DateTimeOffset? LastCheckInAt { get; private set; }

    public static GoalItem Create(
        Guid tenantId,
        Guid ownerUserId,
        string cycleCode,
        string level,
        string title,
        string metricUnit,
        decimal targetValue,
        decimal currentValue,
        string? lastCheckInNote = null,
        DateTimeOffset? lastCheckInAt = null)
    {
        if (targetValue <= 0)
        {
            throw new DomainException("Target value must be greater than zero.");
        }

        var item = new GoalItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            OwnerUserId = ownerUserId,
            CycleCode = cycleCode.Trim(),
            Level = level.Trim().ToUpperInvariant(),
            Title = title.Trim(),
            MetricUnit = metricUnit.Trim(),
            TargetValue = targetValue,
            CurrentValue = Math.Max(0, currentValue),
            LastCheckInNote = string.IsNullOrWhiteSpace(lastCheckInNote) ? null : lastCheckInNote.Trim(),
            LastCheckInAt = lastCheckInAt,
            CreatedAt = DateTimeOffset.UtcNow
        };
        item.RecalculateProgress();
        return item;
    }

    public void CheckIn(decimal currentValue, string? statusOverride, string? note)
    {
        CurrentValue = Math.Max(0, currentValue);
        RecalculateProgress(statusOverride);
        LastCheckInNote = string.IsNullOrWhiteSpace(note) ? LastCheckInNote : note.Trim();
        LastCheckInAt = DateTimeOffset.UtcNow;
        UpdatedAt = DateTimeOffset.UtcNow;
    }

    private void RecalculateProgress(string? statusOverride = null)
    {
        var rawPercent = (int)Math.Round(Math.Min(100m, (CurrentValue / TargetValue) * 100m));
        ProgressPercent = Math.Max(0, rawPercent);

        if (!string.IsNullOrWhiteSpace(statusOverride))
        {
            Status = statusOverride.Trim().ToUpperInvariant();
            return;
        }

        if (ProgressPercent >= 100)
        {
            Status = GoalStatuses.Completed;
        }
        else if (ProgressPercent >= 65)
        {
            Status = GoalStatuses.OnTrack;
        }
        else if (ProgressPercent >= 40)
        {
            Status = GoalStatuses.AtRisk;
        }
        else
        {
            Status = GoalStatuses.Behind;
        }
    }
}

public sealed class KnowledgeArticle : TenantScopedEntity
{
    private KnowledgeArticle() { }

    public string Slug { get; private set; } = string.Empty;
    public string Category { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Summary { get; private set; } = string.Empty;
    public string BodyMarkdown { get; private set; } = string.Empty;
    public string UpdatedByName { get; private set; } = string.Empty;
    public int Version { get; private set; } = 1;
    public bool IsPublished { get; private set; } = true;

    public static KnowledgeArticle Create(
        Guid tenantId,
        string slug,
        string category,
        string title,
        string summary,
        string bodyMarkdown,
        string updatedByName)
    {
        return new KnowledgeArticle
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            Slug = slug.Trim().ToLowerInvariant(),
            Category = category.Trim(),
            Title = title.Trim(),
            Summary = summary.Trim(),
            BodyMarkdown = bodyMarkdown,
            UpdatedByName = updatedByName.Trim(),
            Version = 1,
            IsPublished = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdateContent(string category, string title, string summary, string bodyMarkdown, string updatedByName)
    {
        Category = category.Trim();
        Title = title.Trim();
        Summary = summary.Trim();
        BodyMarkdown = bodyMarkdown;
        UpdatedByName = updatedByName.Trim();
        Version += 1;
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class UserPreference : TenantScopedEntity
{
    private UserPreference() { }

    public Guid UserId { get; private set; }
    public string Theme { get; private set; } = "light";
    public string Language { get; private set; } = "th";
    public bool EmailNotifications { get; private set; } = true;
    public bool PushNotifications { get; private set; } = true;
    public bool ApprovalAlerts { get; private set; } = true;
    public bool WeeklyDigest { get; private set; }
    public string? Phone { get; private set; }
    public string? EmergencyContactName { get; private set; }
    public string? EmergencyContactPhone { get; private set; }
    public string? AddressText { get; private set; }

    public static UserPreference CreateDefault(Guid tenantId, Guid userId)
    {
        return new UserPreference
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            Theme = "light",
            Language = "th",
            EmailNotifications = true,
            PushNotifications = true,
            ApprovalAlerts = true,
            WeeklyDigest = false,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void UpdatePreferences(
        string theme,
        string language,
        bool emailNotifications,
        bool pushNotifications,
        bool approvalAlerts,
        bool weeklyDigest,
        string? phone,
        string? emergencyContactName,
        string? emergencyContactPhone,
        string? addressText)
    {
        Theme = theme == "dark" ? "dark" : "light";
        Language = language == "en" ? "en" : "th";
        EmailNotifications = emailNotifications;
        PushNotifications = pushNotifications;
        ApprovalAlerts = approvalAlerts;
        WeeklyDigest = weeklyDigest;
        Phone = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
        EmergencyContactName = string.IsNullOrWhiteSpace(emergencyContactName) ? null : emergencyContactName.Trim();
        EmergencyContactPhone = string.IsNullOrWhiteSpace(emergencyContactPhone) ? null : emergencyContactPhone.Trim();
        AddressText = string.IsNullOrWhiteSpace(addressText) ? null : addressText.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class PersonalChangeRequest : TenantScopedEntity
{
    private PersonalChangeRequest() { }

    public Guid UserId { get; private set; }
    public string FieldName { get; private set; } = string.Empty;
    public string OldValue { get; private set; } = string.Empty;
    public string NewValue { get; private set; } = string.Empty;
    public string Reason { get; private set; } = string.Empty;
    public string Status { get; private set; } = RequestStatuses.Pending;
    public Guid? ApproverUserId { get; private set; }
    public DateTimeOffset? ReviewedAt { get; private set; }
    public string? ReviewComment { get; private set; }

    public static PersonalChangeRequest Create(
        Guid tenantId,
        Guid userId,
        string fieldName,
        string oldValue,
        string newValue,
        string reason)
    {
        return new PersonalChangeRequest
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            UserId = userId,
            FieldName = fieldName.Trim(),
            OldValue = oldValue.Trim(),
            NewValue = newValue.Trim(),
            Reason = reason.Trim(),
            Status = RequestStatuses.Pending,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Review(bool approve, Guid approverUserId, string? comment)
    {
        if (Status != RequestStatuses.Pending)
        {
            throw new DomainException("This change request has already been reviewed.");
        }

        Status = approve ? RequestStatuses.Approved : RequestStatuses.Rejected;
        ApproverUserId = approverUserId;
        ReviewedAt = DateTimeOffset.UtcNow;
        ReviewComment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        UpdatedAt = DateTimeOffset.UtcNow;
    }
}

public sealed class HelpGuideItem : TenantScopedEntity
{
    private HelpGuideItem() { }

    public string ModuleKey { get; private set; } = "core";
    public string ItemType { get; private set; } = "GUIDE";
    public string TitleTh { get; private set; } = string.Empty;
    public string TitleEn { get; private set; } = string.Empty;
    public string BodyTh { get; private set; } = string.Empty;
    public string BodyEn { get; private set; } = string.Empty;
    public string? VersionTag { get; private set; }
    public int DisplayOrder { get; private set; }
    public bool IsPublished { get; private set; } = true;

    public static HelpGuideItem Create(
        Guid tenantId,
        string moduleKey,
        string itemType,
        string titleTh,
        string titleEn,
        string bodyTh,
        string bodyEn,
        string? versionTag,
        int displayOrder)
    {
        return new HelpGuideItem
        {
            Id = Guid.NewGuid(),
            TenantId = tenantId,
            ModuleKey = moduleKey.Trim().ToLowerInvariant(),
            ItemType = itemType.Trim().ToUpperInvariant(),
            TitleTh = titleTh.Trim(),
            TitleEn = titleEn.Trim(),
            BodyTh = bodyTh.Trim(),
            BodyEn = bodyEn.Trim(),
            VersionTag = string.IsNullOrWhiteSpace(versionTag) ? null : versionTag.Trim(),
            DisplayOrder = displayOrder,
            IsPublished = true,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}
