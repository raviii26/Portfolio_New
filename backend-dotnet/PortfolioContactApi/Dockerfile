FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY PortfolioContactApi.csproj ./
RUN dotnet restore PortfolioContactApi.csproj

COPY . ./
RUN dotnet publish PortfolioContactApi.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish ./

ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
ENV PORT=8080

ENTRYPOINT ["dotnet", "PortfolioContactApi.dll"]
