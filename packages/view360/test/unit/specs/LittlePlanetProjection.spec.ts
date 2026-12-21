import View360 from "~/View360";
import { LittlePlanetProjection } from "~/projection";
import { createSandbox } from "test-utils";

describe("LittlePlanetProjection", () => {
  it("keeps the same pixel scale on both axes after resizing", async () => {
    const sandbox = createSandbox();
    const canvas = document.createElement("canvas");

    sandbox.appendChild(canvas);
    canvas.style.width = "192px";
    canvas.style.height = "96px";

    // A pole cap in an equirectangular texture projects to a circle.
    const source = document.createElement("canvas");
    source.width = 256;
    source.height = 128;
    const sourceContext = source.getContext("2d")!;
    sourceContext.fillStyle = "#fff";
    sourceContext.fillRect(0, 0, 256, 32);
    sourceContext.fillStyle = "#000";
    sourceContext.fillRect(0, 32, 256, 96);

    const viewer = new View360(sandbox, {
      projection: new LittlePlanetProjection({ src: source.toDataURL() }),
      autoInit: false,
      autoResize: false,
      initialPitch: 90
    });

    try {
      await viewer.init();

      const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl"))!;
      for (const [width, height] of [[192, 96], [120, 120], [96, 144]]) {
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        viewer.resize();

        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const pixel = new Uint8Array(4);
        const countBright = (dx: number, dy: number) => {
          let visible = 0;
          for (let offset = 1; offset < Math.min(centerX, centerY); ++offset) {
            gl.readPixels(centerX + offset * dx, centerY + offset * dy, 1, 1,
              gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            if (pixel[0] > 200) visible++;
          }
          return visible;
        };
        const horizontal = countBright(1, 0);
        const vertical = countBright(0, 1);

        expect(vertical, `visible cap at ${width} × ${height}`).to.be.greaterThan(2);
        expect(horizontal, `horizontal vs. vertical cap radius at ${width} × ${height}`)
          .to.be.closeTo(vertical, 2);
      }
    } finally {
      viewer.destroy();
      sandbox.remove();
    }
  });
});
