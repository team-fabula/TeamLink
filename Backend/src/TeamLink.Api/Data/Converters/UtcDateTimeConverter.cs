using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TeamLink.Api.Data.Converters;

public sealed class UtcDateTimeConverter : ValueConverter<DateTime, DateTime>
{
    public UtcDateTimeConverter()
        : base(
            value => ToUtc(value),
            value => DateTime.SpecifyKind(value, DateTimeKind.Utc))
    {
    }

    private static DateTime ToUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => throw new InvalidOperationException(
                "DateTime values must have Kind.Utc or Kind.Local; Unspecified values do not identify an instant.")
        };
    }
}
