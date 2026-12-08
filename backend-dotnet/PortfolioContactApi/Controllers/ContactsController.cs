using Microsoft.AspNetCore.Mvc;
using PortfolioContactApi.Models;
using PortfolioContactApi.Services;

namespace PortfolioContactApi.Controllers;

[ApiController]
[Route("api/contacts")]
[Produces("application/json")]
public sealed class ContactsController : ControllerBase
{
    private readonly SqlContactRepository _repository;
    private readonly ILogger<ContactsController> _logger;

    public ContactsController(SqlContactRepository repository, ILogger<ContactsController> logger)
    {
        _repository = repository;
        _logger = logger;
    }

    [HttpGet("/api/health")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken)
    {
        try
        {
            var ok = await _repository.CheckHealthAsync(cancellationToken);
            return Ok(new
            {
                success = ok,
                status = ok ? "Healthy" : "Degraded",
                service = "PortfolioContactApi",
                database = "Connected",
                timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Database health check failed.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                success = false,
                status = "Unhealthy",
                service = "PortfolioContactApi",
                database = "Disconnected",
                timestamp = DateTime.UtcNow
            });
        }
    }

    [HttpGet]
    [ProducesResponseType(typeof(ContactsListResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetContacts(CancellationToken cancellationToken)
    {
        try
        {
            var rows = await _repository.GetAllAsync(cancellationToken);
            var contacts = rows
                .Select(c => new ContactItemDto(
                    c.Id,
                    c.Name,
                    c.Email,
                    c.Subject,
                    c.Message,
                    c.CreatedAt))
                .ToList();

            return Ok(new ContactsListResponse(
                Success: true,
                Message: "Contacts retrieved successfully.",
                Count: contacts.Count,
                Contacts: contacts));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to retrieve contact submissions.");
            return StatusCode(StatusCodes.Status500InternalServerError, new ApiResponse<object>(
                Success: false,
                Message: "Unable to retrieve contact submissions at the moment."));
        }
    }

    [HttpPost]
    [ProducesResponseType(typeof(ApiResponse<ContactSubmissionData>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> SubmitContact([FromBody] CreateContactRequest request, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            var firstError = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Please check your input and try again.";

            return BadRequest(new ApiResponse<object>(
                Success: false,
                Message: firstError));
        }

        try
        {
            var created = await _repository.CreateAsync(request, cancellationToken);
            return Created($"/api/contacts/{created.Id}", new ApiResponse<ContactSubmissionData>(
                Success: true,
                Message: "Thank you for reaching out! Your message has been received, and I will get back to you shortly.",
                Data: new ContactSubmissionData(created.Id, created.CreatedAt)));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to save contact submission.");
            return StatusCode(StatusCodes.Status500InternalServerError, new ApiResponse<object>(
                Success: false,
                Message: "We encountered an issue processing your message. Please try again later."));
        }
    }
}
