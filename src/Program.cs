using System.Diagnostics;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var folder = Path.Combine(app.Environment.WebRootPath, "data");
var data = new AccidentStore(folder);

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/health", () => new { status = "ok", records = data.Events.Length });
app.MapGet("/api/areas", () => Results.File(Path.Combine(folder, "areas.geojson"), "application/geo+json"));
app.MapGet("/api/quality", () => Results.File(Path.Combine(folder, "quality.json"), "application/json"));
app.MapGet("/api/events", () => Results.File(Path.Combine(folder, "events.json"), "application/json"));
app.MapGet("/api/summary", ([AsParameters] Selection filter) =>
{
    if (!data.Valid(filter)) return Results.BadRequest("Filter prüfen.");
    var rows = data.Select(filter);
    return Results.Ok(new
    {
        total = rows.Length,
        severeOrFatal = rows.Count(r => r.K < 3),
        bike = rows.Count(r => (r.B & 1) > 0),
        unassigned = rows.Count(r => r.S == ""),
        monthly = Enumerable.Range(1, 12).Select(m => rows.Count(r => r.M == m)),
        areas = rows.GroupBy(r => r.S).Select(g => new { id = g.Key, count = g.Count() }).OrderByDescending(g => g.count)
    });
});
app.MapGet("/api/export.csv", ([AsParameters] Selection filter) =>
{
    if (!data.Valid(filter)) return Results.BadRequest("Filter prüfen.");
    return Results.File(data.Export(filter), "text/csv; charset=utf-8", "HanseGeo.csv");
});
if (OperatingSystem.IsWindows() && Environment.GetEnvironmentVariable("HANSEGEO_DESKTOP") == "1")
    app.Lifetime.ApplicationStarted.Register(() =>
    {
        var address = app.Urls.First(u => u.StartsWith("http://127.0.0.1:"));
        Console.WriteLine(address);
        try { Process.Start(new ProcessStartInfo(address) { UseShellExecute = true }); }
        catch (Exception) { Console.WriteLine("Bitte die Adresse im Browser öffnen."); }
    });
app.Run();
