import { verify } from "otplib";

export default function verifyTotp(code: string, secret: string) {
  return verify({ secret, token: code });
}

