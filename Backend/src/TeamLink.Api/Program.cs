using TeamLink.Api.Common;

var builder = WebApplication.CreateBuilder(args);

builder.Logging.AddApplicationLogging(builder.Environment);
builder.Services.AddCommonServices(builder.Configuration);
builder.Services.AddCommonEventBus(builder.Configuration);
builder.Services.AddCommonRealtime(builder.Configuration);

var app = builder.Build();

await app.ApplyDatabaseMigrationsAsync();
app.UseCommonMiddleware();
app.UseCommonRealtime();

app.Run();