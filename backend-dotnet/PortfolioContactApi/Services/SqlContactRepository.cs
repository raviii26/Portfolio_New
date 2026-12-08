using Microsoft.Data.SqlClient;
using PortfolioContactApi.Models;

namespace PortfolioContactApi.Services;

public sealed class SqlContactRepository
{
    private readonly string _connectionString;

    public SqlContactRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Missing ConnectionStrings:DefaultConnection.");
    }

    public async Task EnsureSchemaAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            IF OBJECT_ID(N'dbo.Contacts', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.Contacts (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    Name NVARCHAR(120) NOT NULL,
                    Email NVARCHAR(160) NOT NULL,
                    Subject NVARCHAR(200) NOT NULL,
                    Message NVARCHAR(4000) NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                );
            END
            """;

        await using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync(cancellationToken);
        await using var cmd = new SqlCommand(sql, conn);
        await cmd.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task<bool> CheckHealthAsync(CancellationToken cancellationToken = default)
    {
        await using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync(cancellationToken);
        await using var cmd = new SqlCommand("SELECT 1", conn);
        var result = await cmd.ExecuteScalarAsync(cancellationToken);
        return Convert.ToInt32(result) == 1;
    }

    public async Task<ContactRecord> CreateAsync(CreateContactRequest request, CancellationToken cancellationToken = default)
    {
        const string sql = """
            INSERT INTO dbo.Contacts (Name, Email, Subject, Message)
            OUTPUT INSERTED.Id, INSERTED.Name, INSERTED.Email, INSERTED.Subject, INSERTED.Message, INSERTED.CreatedAt
            VALUES (@Name, @Email, @Subject, @Message);
            """;

        var name = request.Name.Trim();
        var email = request.Email.Trim();
        var subject = string.IsNullOrWhiteSpace(request.Subject)
            ? "Portfolio Inquiry"
            : request.Subject.Trim();
        var message = request.Message.Trim();

        await using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync(cancellationToken);
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@Name", name);
        cmd.Parameters.AddWithValue("@Email", email);
        cmd.Parameters.AddWithValue("@Subject", subject);
        cmd.Parameters.AddWithValue("@Message", message);

        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        await reader.ReadAsync(cancellationToken);

        return new ContactRecord(
            Id: reader.GetInt32(0),
            Name: reader.GetString(1),
            Email: reader.GetString(2),
            Subject: reader.GetString(3),
            Message: reader.GetString(4),
            CreatedAt: reader.GetDateTime(5)
        );
    }

    public async Task<IReadOnlyList<ContactRecord>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, Name, Email, Subject, Message, CreatedAt
            FROM dbo.Contacts
            ORDER BY CreatedAt DESC;
            """;

        var contacts = new List<ContactRecord>();

        await using var conn = new SqlConnection(_connectionString);
        await conn.OpenAsync(cancellationToken);
        await using var cmd = new SqlCommand(sql, conn);
        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);

        while (await reader.ReadAsync(cancellationToken))
        {
            contacts.Add(new ContactRecord(
                Id: reader.GetInt32(0),
                Name: reader.GetString(1),
                Email: reader.GetString(2),
                Subject: reader.GetString(3),
                Message: reader.GetString(4),
                CreatedAt: reader.GetDateTime(5)
            ));
        }

        return contacts;
    }
}
