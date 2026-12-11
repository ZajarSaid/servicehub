export async function readBoundedJson(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let input = "";
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2_810_000) {
      await reader.cancel();
      return null;
    }
    input += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(input + decoder.decode()) as unknown;
  } catch {
    return null;
  }
}
