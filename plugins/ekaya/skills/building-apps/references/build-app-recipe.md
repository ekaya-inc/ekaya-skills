---
name: build-app
description: Build an Application's Hosted App in this order. Each step names the tool whose description states the rules.
metadata:
    state: shipped
    version: v1
    checksum: sha256:48aad9508c27f0062486336ba6d0f835c3a5653f813591fe60ad9010075dbdf0
---

# Build an app

Build an Application's Hosted App in this order. Each step names the tool whose description states the rules.

## Open the Application

1. Read describe_project. Its answer states the Project's stage, the Applications you can open, and the tools this connection offers.
2. Open the Application with describe_application, or create it with create_application. Each tool's description states how.

## Store data and author Requests

1. When the app stores data, create that storage through the Project database migration tools when your connection offers it. The tool you are offered states the rules.
2. Author and approve the Requests the page needs when your connection offers it. The tool you are offered states the rules.

## Write the page, publish it, and share it

1. Read describe_hosted_app_publishing before writing the page. It states the page policy and, when it lists one, the platform kit. That tool's description states the rules for the page.
2. For charts and components, link the platform kit that describe_hosted_app_publishing lists; it is the default. An app may use its own design instead.
3. Publish with publish_app_version, setting strict_recording to true and declaring the Request ids the page calls. That tool's description states the rules.
4. Share the app with Roles through set_app_access. That tool's description states the rules.
