using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace LittleHeart.Api.Infrastructure;

/// <summary>
/// Browsers send "2026-11-23T10:30" (no seconds) from datetime-local inputs, which the default
/// System.Text.Json DateTime parser rejects. This converter accepts it and writes the same shape back.
/// </summary>
public sealed class LocalDateTimeConverter : JsonConverter<DateTime>
{
    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        => DateTime.Parse(reader.GetString()!, CultureInfo.InvariantCulture, DateTimeStyles.None);

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
        => writer.WriteStringValue(value.ToString("yyyy-MM-dd'T'HH:mm", CultureInfo.InvariantCulture));
}

/// <summary>The Angular form sends "" for an empty date input. Treat that as null.</summary>
public sealed class NullableDateOnlyConverter : JsonConverter<DateOnly?>
{
    public override DateOnly? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Null) return null;
        var text = reader.GetString();
        return string.IsNullOrWhiteSpace(text) ? null : DateOnly.Parse(text, CultureInfo.InvariantCulture);
    }

    public override void Write(Utf8JsonWriter writer, DateOnly? value, JsonSerializerOptions options)
    {
        if (value is null) writer.WriteNullValue();
        else writer.WriteStringValue(value.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
    }
}
