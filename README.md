# BingeX — Frontend

A modern, glassmorphic movie & TV series discovery, watch-tracking, and playlist curation web application.

## Live Deployment

- **Live App:** https://binge-x-eosin.vercel.app 

---

## Overview

BingeX provides a streamlined streaming-companion experience where users can discover titles, manage separate Movie and Series watchlists, track episode-by-episode progress, curate public or private playlists, and ask an AI assistant for tailored recommendations based on their watch history.

## Key Features

- **Explore & Discovery (`/`)**:
  - 5-slide animated Spotlight carousel (`ExploreBanner`) featuring trending, airing, critics' pick, and hidden-gem titles.
  - Lazy-loaded horizontal media rows for **Trending Now**, **Popular This Week**, **Top Rated Movies / Series**, **Continue Watching**, and genre/keyword-curated rows.
  - Live header search autocomplete (`Movies`, `Series`, and `People`) plus full search results with `All | Movies | Series | Playlists` tabs.
- **Top 250 Lists (`/top-movies`, `/top-series`)**:
  - Ranked 250-title catalogs presented in a 42-card (`6 × 7`) grid with clean circular pagination.
- **Movie, Series & Person Detail Pages (`/movie/:id`, `/tv/:id`, `/person/:id`)**:
  - Poster, overview, release/air dates, runtime, `On-going` / `Finished` status badges, YouTube trailer modal, and circular cast/director/producer credits linking to person filmographies.
  - Interactive TV season accordions with episode air dates, one-click season completion, unreleased-episode locks, and skip-ahead confirmation for marking previous episodes.
- **Continue Watching**:
  - Tracks in-progress series on both Explore and Profile with progress bars and 1-click marking for the next released unwatched episode.
- **Watchlist (`/watchlist`)**:
  - Protected, user-scoped watchlists separated into **Movies** and **Series** tabs with live counts and automatic removal when marked watched.
- **Custom Playlists (`/playlists`, `/playlists/:id`)**:
  - Create **Public** or **Private** collections with tags and 2×2 poster collages.
  - Browse **My Lists**, **Saved Lists**, and **Discover Public** (search by title, description, or `#tag`), with like, save, share, and clone support.
  - Private, saved, and cloned playlists are access-controlled behind authentication.
- **Profile & Watch Stats (`/profile`, `/watched/movies`, `/watched/series`)**:
  - Custom profile banner, avatar, bio, `Member since` date, and Cloudinary image upload modal.
  - Formatted watch stats (**Movies Watched**, **Movie Watch Time**, **Episodes Watched**, **Series Watch Time**) and paginated watch history.
- **For You AI Concierge (`/for-you`)**:
  - Protected Gemini-powered chatbot scoped to movies & TV series, personalized with the user's MongoDB watch history and verified against live TMDB cards.
- **Authentication (`/login`, `/signup`, `/verify-otp`, `/forgot-password`)**:
  - Glassmorphic GSAP-animated portal over a staggered poster backdrop supporting email/phone OTP signup, password reset, and Google Sign-In (`@react-oauth/google`).
  - Supports both Dark and Light glassmorphic themes.

## Tech Stack

- **Framework & Routing:** React 19, Vite, React Router v7
- **Styling & Animation:** Tailwind CSS v4, GSAP, Lucide React
- **Networking & Auth:** Axios (`withCredentials`), `@react-oauth/google`
