// Release the backing store between pages, including on encoding failure.
export async function paperImage(canvas) {
  try {
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.94),
    );
    if (blob) return await blob.arrayBuffer();
    const jpeg = canvas.toDataURL("image/jpeg", 0.94);
    if (!jpeg.startsWith("data:image/jpeg;base64,"))
      throw Error("สร้างภาพใบงานไม่ได้ กรุณาลองใหม่");
    return jpeg;
  } finally {
    canvas.width = canvas.height = 1;
  }
}
