---
Title: Authentication Configuration
---

# Authentication Configuration
This guide outlines the configuration of authentication methods within the application, focusing on OAuth2 and its parameters as defined in app.config.json. It also provides examples for integrating with different identity providers (IdPs) such as Keycloak and Auth0.

# Authentication Types
The authType parameter specifies the authentication method, with BASIC and OAUTH as possible values. The default setting is BASIC.

```json
{
    "authType": "OAUTH"
}
```

## Session Timeout

ADF can track user activity and show a countdown dialog before logging out an idle authenticated session. Register the feature with `provideSessionTimeout` in your application providers:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideSessionTimeout } from '@alfresco/adf-core';

export const appConfig: ApplicationConfig = {
    providers: [
        provideSessionTimeout({
            enabled: true,
            idleTimeoutMs: 30 * 60 * 1000,
            dialogTimeoutMs: 60 * 1000
        })
    ]
};
```

The same values can be configured in `app.config.json` with the `sessionTimeout` key:

```json
{
    "sessionTimeout": {
        "enabled": true,
        "idleTimeoutMs": 1800000,
        "dialogTimeoutMs": 60000
    }
}
```

Registering `provideSessionTimeout` enables the feature: `enabled` defaults to `true`, so the countdown is active unless you set `enabled` to `false` in `app.config.json` or in the options passed to `provideSessionTimeout`. The default idle timeout is 30 minutes, and the default dialog timeout is 60 seconds. Values passed to `provideSessionTimeout` take precedence over values from `app.config.json`.

Applications can defer startup until another async condition is enabled:

```ts
provideSessionTimeout({
    startWhen: () => featureService.isOn$('session-timeout-feature')
});
```

Whether the user clicks **Log out** in the countdown dialog or leaves it unanswered until the countdown elapses, the normal logout flow runs and the user is redirected to the configured IdP/login page. The same logout is broadcast to other tabs so every session ends together.

# OAuth2 Configuration
OAuth2 is a protocol that allows the application to authorize operations without exposing user credentials. The configuration includes several parameters essential for setting up OAuth2 authentication.

## Required Parameters

    
    host: The base URL of the authorization server.
    
    clientId: The ID assigned to the application by the authorization server.
    
    scope: The scope of the access request.
    
## Optional Parameters
    
    oidc: Defines the use of OpenID Connect during the implicit flow.
    
    issuer: The issuer's URI.
    
    silentLogin: Enables silent authentication.
    
    secret: Deprecated and removed. The application's secret, used for secure authentication.
    
    redirectUri: Where to redirect after a successful login.
    
    postLogoutRedirectUri: Where to redirect after logging out.
    
    refreshTokenTimeout, silentRefreshRedirectUri, silentRefreshTimeout: Control refresh token behavior.
    
    publicUrls: URLs that do not require authentication.
    
    dummyClientSecret: A workaround for auth servers requiring a client secret for the password flow.
    
    skipIssuerCheck: Whether to skip issuer validation in the discovery document.
    
    strictDiscoveryDocumentValidation: Ensures all URLs in the discovery document start with the issuer's URL.
    
    implicitFlow, codeFlow: Configure the flow for authentication.
    
    logoutUrl: The URL for logging out.

    logoutParameters: Specifies parameters to be included in the logout request as an array of strings, such as ["client_id", "returnTo", "response_type"]. This allows for dynamic configuration of logout parameters tailored to specific IdP requirements.

    audience: Identifies the recipients of the token.

    customQueryParams: Static query parameters appended to the OIDC authorization request, provided as an object of key/value pairs (for example { "tenant_hint": "alfresco" }). Each entry is added to every login/authorize redirect, letting you send provider-specific hints to the identity provider without code changes. The audience parameter, when set, always takes precedence over a key of the same name.

## Front-channel logout

When several applications share the same identity provider session, logging out from one of them must not leave the others working with the tokens of the previous user.

ADF ships the static page `assets/frontchannel-logout.html`, an implementation of [OpenID Connect Front-Channel Logout](https://openid.net/specs/openid-connect-frontchannel-1_0.html). Register its URL as the front-channel logout URI of the client in the identity provider, with the session parameters enabled, for example:

    https://my-host/my-app/assets/frontchannel-logout.html

The page is packaged in `@alfresco/adf-core/bundles/assets`. Applications that copy this folder to `/assets` serve it with no extra step; otherwise add the file to the application assets. In the identity provider, set `frontchannel_logout_session_required` to `true` on the client, so that the `iss` and `sid` query parameters are sent.

When a session ends, the identity provider loads the page in a hidden iframe with the `iss` and `sid` query parameters. The page removes the OAuth items stored by every application on the same origin whose `id_token` belongs to that session. It needs no configuration, never redirects and never calls the network. The page must be allowed to be framed by the identity provider, and the identity provider must be on the same site as the application, otherwise the browser gives the iframe a separate storage.

# Examples
## Keycloak Configuration
```json 
{
    "authType": "OAUTH",
    "oauth2": {
    "host": "{protocol}//{hostname}{:port}/auth/realms/alfresco",
    "clientId": "alfresco",
    "scope": "openid profile email",
    "implicitFlow": false,
    "codeFlow": true,
    "silentLogin": true,
    "publicUrls": ["**/preview/s/*", "**/settings"],
    "redirectSilentIframeUri": "{protocol}//{hostname}{:port}/assets/silent-refresh.html",
    "redirectUri": "/",
    "redirectUriLogout": "/",
    "skipIssuerCheck": true,
    "strictDiscoveryDocumentValidation": false,
    "customQueryParams": { "tenant_hint": "alfresco" }
    }
}
```

## Auth0 Configuration
```json 
{
  "authType": "OAUTH",
  "oauth2": {
    "host": "https://your-idp.auth0.com",
    "clientId": "",
    "scope": "openid profile email offline_access",
    "implicitFlow": false,
    "codeFlow": true,
    "silentLogin": true,
    "publicUrls": [
      "**/preview/s/*",
      "**/settings"
    ],
    "redirectSilentIframeUri": "{protocol}//{hostname}{:port}/assets/silent-refresh.html",
    "redirectUri": "/",
    "redirectUriLogout": "/",
    "logoutUrl": "https://your-idp.auth0.com/v2/logout",
    "logoutParameters": ["client_id", "returnTo"],
    "audience": "http://localhost:3000",
    "skipIssuerCheck": true,
    "strictDiscoveryDocumentValidation": false
  }
}
```
## Cognito Configuration
```json
{
    "oauth2": {
        "host": "https://cognito-idp.your-idp-url",
        "clientId": "",
        "scope": "openid profile email",
        "implicitFlow": false,
        "codeFlow": true,
        "silentLogin": true,
        "publicUrls": ["**/preview/s/*", "**/settings"],
        "redirectSilentIframeUri": "{protocol}//{hostname}{:port}/assets/silent-refresh.html",
        "redirectUri": "http://your-env-name/view/authentication-confirmation/",
        "redirectUriLogout": "/",
        "logoutParameters": ["client_id", "redirect_uri", "response_type"],
        "logoutUrl": "https://your-idp-url/oauth2/logout",
        "skipIssuerCheck": true,
        "strictDiscoveryDocumentValidation": false
    }
}
```

### Handling Redirects with Amazon Cognito
When integrating with Amazon Cognito, special handling is required to ensure that the application can properly process authentication confirmation redirects, particularly when using hash-based routing in Angular applications. Due to Cognito's restrictions on redirect URLs, which do not allow fragments (#), you may encounter issues when the redirect URI points directly to a route within a single-page application (SPA) that relies on hash-based navigation.

To address this, include the following script tag within the <head> section of your index.html file. This script checks the current URL path for a specific pattern (view/authentication-confirmation) and modifies the URL to include a hash (#) if it's missing, ensuring the application correctly handles the redirect after Cognito authentication:

```html
<script>
    (function() {
        if (window.location.pathname.includes('view/authentication-confirmation') && !window.location.pathname.includes('#')) {
            window.location.replace('/#' + window.location.pathname + window.location.search);
        }
    })();
</script>
```

Adjust the above examples according to your specific environment and authentication provider settings. These configurations ensure that the application can securely authenticate users through OAuth2, aligning with the current best practices in web application security.
