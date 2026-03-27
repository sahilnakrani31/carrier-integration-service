# Carrier Integration Service

A robust, extensible shipping carrier integration service built in TypeScript. This service currently supports the **UPS Rating API** and is designed to easily scale to other carriers and operations.

## Architecture Decisions

### 1. Strategy/Provider Pattern
The service uses a provider-centric architecture. Each carrier (UPS, FedEx, etc.) implements a common `Carrier` interface. Specific operations like `Rating` are encapsulated in their own classes within the provider's scope.

### 2. Normalized Domain Models
The caller interacts only with normalized domain models (`RateRequest`, `RateResponse`).

### 3. Robust OAuth 2.0 Management
The `OAuthManager` handles the full token lifecycle: caching and proactive refresh.

### 4. Structured Error Handling
Custom error hierarchy ensures failures are predictable.

### 5. Runtime Validation
Using **Zod**, all external API responses are validated at the boundary.

## Getting Started

### Installation
```bash
npm install
```

### Testing
```bash
npm test
```
