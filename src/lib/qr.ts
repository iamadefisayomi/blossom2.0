import "server-only"
import QRCode from "qrcode"

export async function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 0, color: { dark: "#183b32", light: "#ffffff" } })
}
