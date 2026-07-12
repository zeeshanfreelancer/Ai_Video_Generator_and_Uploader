# Slideshow Generator

A desktop app for creating polished AI-narrated slideshow and video content from images, text, audio, and motion effects.

This project combines a React frontend with an Electron desktop shell and native video generation workflows. It is designed for creators who want to turn static image sets into short-form videos with captions, voiceovers, background music, pan/zoom movement, visual effects, and YouTube upload support.

## Highlights

- Advanced slideshow video generation with text scrolling and timing controls
- Pan/zoom video generator for social media storytelling
- Effect-based generator for cinematic transitions and motion styling
- AI voice narration support using XTTS and Windows system TTS voices
- Subtitle import support for SRT and VTT files
- Batch video processing and project save/load workflows
- YouTube profile-based upload tooling for publishing generated videos

## Tech Stack

- Electron for the desktop application shell
- React + Vite for the frontend UI
- FFmpeg-based video processing
- Skia Canvas for rendering graphics and visual effects
- XTTS for local AI voice generation
- Python server support for the TTS backend

## Project Structure

```text
client/           React frontend source
main/             Electron main process and generation logic
xtts/             XTTS bundled server, models, and voice assets
video-temp/       Temporary render/cache workspace
```

## Main Features

### 1. Advanced Video Generator
Generate slideshow-style videos using images, text overlays, custom fonts, effects, scroll direction, and narration audio.

### 2. Pan/Zoom Video Generator
Create vertical motion-based videos for social platforms with adjustable zoom, shake, pan magnitude, and timing.

### 3. Effect Generator
Build stylized image-to-video transitions with presets, fades, and layered effects.

### 4. Upload and Batch Workflows
Manage batch exports, save/load project settings, and upload completed videos to YouTube using stored profiles.

## Quick Start

### Requirements

- Node.js 18+
- npm
- Python 3.10 or 3.11 for XTTS support
- Git LFS enabled if you want the bundled XTTS model files and server assets

### Install dependencies

```bash
npm install
npm install --prefix client
```

### Run the app

```bash
npm start
```

This starts the Vite frontend and launches the Electron desktop app.

### Build for distribution

```bash
npm run build
```

## Notes

- The app uses a bundled XTTS backend under the `xtts/` folder.
- Large voice model assets are tracked with Git LFS, so if files are missing after cloning, run:

```bash
git lfs pull
```

## License

This project is currently distributed as a personal/developer project and is intended for local creative use.

## Contributing

Pull requests and improvements are welcome. If you want to extend the generator, UI, export pipeline, or voice features, feel free to open an issue or a contribution branch.
