# Xuehai Zhou’s research portfolio

[Public site](https://xuehai-zhou.github.io/)

The current GitHub Pages site lives in this directory. The repository also contains the earlier al-folio source and PDFs. Only the files selected by [build-portfolio.mjs](../build-portfolio.mjs) are published.

## Preview

Run these commands from the repository root with Node.js 20 or later and Python 3.

```sh
node build-portfolio.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist-web
```

Open [the local preview](http://127.0.0.1:8000). The 3D viewer loads a binary file over HTTP. The static preview also works when JavaScript is unavailable.

## Editing

- Update the introduction, projects, publications and biography in `index.html`. The project descriptions are in the templates below the video player. The `data-selected` attribute includes a paper in the initial list.
- Replace `Xuehai-Zhou-CV.pdf` with the public version of the CV. The build copies it to the previous PDF address too.
- Keep the asset list in the build script current when adding videos or images. It also maintains the earlier project and publication links.
- Pushing to `main` runs the GitHub Pages workflow. Check the deployment in [Actions](https://github.com/xuehai-zhou/xuehai-zhou.github.io/actions).

## 3D view and media

The [RootWeave example](https://github.com/xuehai-zhou/RootWeave/tree/d2d48e66253ee7a0f09ad3814a1023e7e7533af6) supplies the CT point cloud and traced paths for the viewer. Branch colors group points by the nearest trace. The point cloud view draws a separate decorative halo. The original data and measurements are in RootWeave.

`media/specimen.bin` stores the point and path counts as two little-endian unsigned 32-bit integers. Each point has three signed 16-bit coordinates in units of 1/288 mm. A byte per point assigns its nearest path. Each path starts with an unsigned 16-bit vertex count followed by coordinates in the same format.

The five MP4 clips come from Xuehai Zhou’s root tracing, strawberry tracking and CT imaging demonstrations. Roots in CT opens with a rotating 3D reconstruction and also offers the scanner and slice videos. The videos load only when a visitor opens a project. The typeface licenses are stored alongside the local fonts.
