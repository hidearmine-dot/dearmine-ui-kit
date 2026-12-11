import { describe, expect, it } from "vitest";
import { photoSrcSet, PHOTO_SCENES } from "@/data/scenes";
import { nextSceneLayers, settleSceneLayers } from "@/lib/scene-layers";

describe("nextSceneLayers", () => {
  it("ảnh mới nằm trên, giữ ảnh cũ bên dưới", () => {
    expect(nextSceneLayers(["desk-lamp"], "forest", true)).toEqual(["desk-lamp", "forest"]);
  });

  it("tranh vẽ thay hẳn mọi lớp", () => {
    expect(nextSceneLayers(["desk-lamp", "forest"], "garden", false)).toEqual(["garden"]);
  });

  it("ảnh mới đè lên tranh vẽ (tranh vẫn nằm dưới đến khi ảnh hiện xong)", () => {
    expect(nextSceneLayers(["garden"], "lake", true)).toEqual(["garden", "lake"]);
  });

  it("quay lại cảnh còn trong chồng thì bỏ các lớp phía trên", () => {
    expect(nextSceneLayers(["desk-lamp", "forest", "lake"], "forest", true)).toEqual(["desk-lamp", "forest"]);
    expect(nextSceneLayers(["desk-lamp", "forest"], "desk-lamp", true)).toEqual(["desk-lamp"]);
  });
});

describe("settleSceneLayers", () => {
  it("lớp trên cùng hiện xong thì bỏ lớp dưới", () => {
    expect(settleSceneLayers(["desk-lamp", "forest"], "forest")).toEqual(["forest"]);
  });

  it("lớp đã bị đè (không còn trên cùng) hiện xong thì giữ nguyên", () => {
    const layers = ["desk-lamp", "forest", "lake"];
    expect(settleSceneLayers(layers, "forest")).toBe(layers);
  });
});

describe("photoSrcSet", () => {
  it("có bản 1200px và 2400px", () => {
    expect(photoSrcSet(PHOTO_SCENES[0])).toBe("/media/images/scenes/desk-lamp-1200.jpg 1200w, /media/images/scenes/desk-lamp.jpg 2400w");
  });
});
