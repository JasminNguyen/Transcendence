# Database Schema

## Overview

## Entity Relationship Summary

| Model | Purpose |
|-------|---------|
| `User` | |
| `Session` | |
| `EmailVerificationToken` | |
| `RecoveryCode` | |
| `Friendship` | |
| `FriendRequest` | |
| `Recipe` | |
| `RecipeIngredient` | |
| `RecipeStep` | |
| `RawInput` | |
| `RecipeDraft` | |
| `Ingredient` | |
| `IngredientCategory` | |
| `Unit` | |
| `PreferredUnit` | |
| `Asset` | |
| `Dietary` | |

## Core Models

### User

### Authentication

#### Session

#### EmailVerificationToken

#### RecoveryCode

### Social

#### Friendship

#### FriendRequest

### Recipe Pipeline

#### Recipe

#### RecipeIngredient

#### RecipeStep

#### RawInput

#### RecipeDraft

### Supporting Lookups

#### Ingredient

#### IngredientCategory

#### Unit

#### PreferredUnit

#### Dietary

### Assets

## Key Relationships

## Enums

| Enum | Values |
|------|--------|
| `AssetKind` | `AVATAR`, `RECIPE_IMAGE` |
| `RawInputSourceType` | `PASTE`, `OCR`, `URL` |
| `DraftStatus` | `GENERATING`, `COMPLETE`, `FAILED` |
| `UnitDimension` | `WEIGHT`, `VOLUME`, `COUNT`, `UNSTRUCTURED` |

## Migration Strategy
