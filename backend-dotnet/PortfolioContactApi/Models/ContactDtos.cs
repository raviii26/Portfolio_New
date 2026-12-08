using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace PortfolioContactApi.Models;

public sealed class CreateContactRequest
{
    [Required(ErrorMessage = "Name is required.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "Name must be between 2 and 120 characters.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    [StringLength(160, ErrorMessage = "Email must be 160 characters or fewer.")]
    public string Email { get; set; } = string.Empty;

    [StringLength(200, ErrorMessage = "Subject must be 200 characters or fewer.")]
    public string? Subject { get; set; }

    [Required(ErrorMessage = "Message is required.")]
    [StringLength(4000, MinimumLength = 10, ErrorMessage = "Message must be between 10 and 4000 characters.")]
    public string Message { get; set; } = string.Empty;
}

public sealed record ContactRecord(
    int Id,
    string Name,
    string Email,
    string Subject,
    string Message,
    DateTime CreatedAt
);

public sealed record ContactItemDto(
    int Id,
    string Name,
    string Email,
    string Subject,
    string Message,
    [property: JsonPropertyName("created_at")] DateTime CreatedAt
);

public sealed record ContactSubmissionData(
    int Id,
    DateTime SubmittedAt
);

public sealed record ApiResponse<T>(
    bool Success,
    string Message,
    T? Data = default
);

public sealed record ContactsListResponse(
    bool Success,
    string Message,
    int Count,
    IReadOnlyList<ContactItemDto> Contacts
);
