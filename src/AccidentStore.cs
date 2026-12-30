using System.Text;
using System.Text.Json;

public record Accident(int Y, int M, int D, int H, int K, int L, int B, string S, double X, double A);
public record Selection(int? Year, int? Month, int? Day, int? Hour, int? Severity, int? Mode, string? Area);
public class AccidentStore
{
    public Accident[] Events { get; }
    readonly Dictionary<string, (string Name, string District)> areas = new();
    public AccidentStore(string folder)
    {
        using var geo = JsonDocument.Parse(File.ReadAllBytes(Path.Combine(folder, "areas.geojson")));
        foreach (var f in geo.RootElement.GetProperty("features").EnumerateArray())
        {
            var p = f.GetProperty("properties");
            string Field(string key) => p.GetProperty(key).GetString()!;
            areas.Add(Field("id"), (Field("name"), Field("district")));
        }
        areas.Add("", ("Ohne Zuordnung", ""));
        Events = JsonSerializer.Deserialize<Accident[]>(File.ReadAllBytes(Path.Combine(folder, "events.json")), JsonSerializerOptions.Web)!;
        if (Events.Any(r => !areas.ContainsKey(r.S) || r.K is < 1 or > 3 || r.H is < 0 or > 23 || r.M is < 1 or > 12))
            throw new InvalidDataException("Quelldaten prüfen.");
    }
    public bool Valid(Selection f) =>
        f.Year is null or (>= 2022 and <= 2025) && f.Month is null or (>= 1 and <= 12) &&
        f.Day is null or (>= 1 and <= 7) && f.Hour is null or (>= 0 and <= 23) &&
        f.Severity is null or (>= 1 and <= 3) && f.Mode is null or 1 or 2 or 4 or 8 or 16 or 32 &&
        (f.Area == null || areas.ContainsKey(f.Area));
    public Accident[] Select(Selection f) => Events.Where(r =>
        (f.Year == null || r.Y == f.Year) && (f.Month == null || r.M == f.Month) &&
        (f.Day == null || r.D == f.Day) && (f.Hour == null || r.H == f.Hour) &&
        (f.Severity == null || r.K == f.Severity) && (f.Mode == null || (r.B & f.Mode.Value) != 0) &&
        (f.Area == null || f.Area == r.S)).ToArray();
    public byte[] Export(Selection f)
    {
        var text = new StringBuilder("Jahr;Monat;Wochentag;Stunde;Bezirk;Stadtteil;Kennung;Kategorie;Licht;Rad;Pkw;Fuss;Krad;Gkfz;Sonstige;Lon;Lat\r\n");
        foreach (var r in Select(f))
        {
            var a = areas[r.S];
            text.Append(FormattableString.Invariant($"{r.Y};{r.M};{r.D};{r.H};{a.District};{a.Name};{r.S};{r.K};{r.L};{r.B & 1};{r.B >> 1 & 1};{r.B >> 2 & 1};{r.B >> 3 & 1};{r.B >> 4 & 1};{r.B >> 5 & 1};{r.X};{r.A}\r\n"));
        }
        return [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes(text.ToString())];
    }
}
