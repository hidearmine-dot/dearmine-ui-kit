// Chồng lớp cảnh nền khi đổi cảnh (SceneLayer): cảnh cũ nằm dưới, ảnh mới tải xong mới hiện dần đè lên,
// hiện xong mới bỏ các lớp bên dưới — không có lúc nào nền trống (đen).
// Hàm thuần: danh sách id từ dưới lên trên, phần tử cuối là cảnh đang chọn.

/** Danh sách lớp sau khi cảnh cần hiện đổi thành `id`. */
export function nextSceneLayers(layers: string[], id: string, isPhoto: boolean): string[] {
  // Tranh vẽ hiện ngay, phủ kín: không cần giữ lớp nào bên dưới.
  if (!isPhoto) return [id];
  const at = layers.indexOf(id);
  // Quay lại một cảnh còn nằm trong chồng (đổi qua đổi lại nhanh): bỏ các lớp phía trên nó.
  if (at >= 0) return layers.slice(0, at + 1);
  return [...layers, id];
}

/** Lớp `id` đã hiện xong: nếu nó đang ở trên cùng thì bỏ các lớp bên dưới. */
export function settleSceneLayers(layers: string[], id: string): string[] {
  return layers[layers.length - 1] === id && layers.length > 1 ? [id] : layers;
}
