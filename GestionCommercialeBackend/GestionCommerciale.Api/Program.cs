using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Middleware;
using GestionCommerciale.Api.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Base de données SQL Server
//builder.Services.AddDbContext<AppDbContext>(options =>
//    options.UseSqlServer(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("Default")
    )
);

// Enregistrement des services (injection de dépendances)
builder.Services.AddScoped<IClientService, ClientService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IOrderService, OrderService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Autoriser l'application Angular en local et sur Vercel à appeler l'API
builder.Services.AddCors(options => options.AddPolicy("Angular", policy =>
    policy.WithOrigins(
        "http://localhost:4200",
        "https://gestion-commerciale-isi-digitall.vercel.app")
        .AllowAnyHeader()
        .AllowAnyMethod()));

var app = builder.Build();

app.UseMiddleware<ErrorHandlingMiddleware>();   // doit être en premier pour attraper les erreurs
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors("Angular");
app.MapControllers();

app.Run();
