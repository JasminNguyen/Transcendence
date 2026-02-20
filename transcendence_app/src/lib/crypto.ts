import crypto from "crypto"; //for random byte generation and hashing the session tokens

/**
 * brief - hashes the input string using SHA-256 and returns the hexadecimal representation of the hash
 * @param input - the string to be hashed
 * @returns a hexadecimal string representing the SHA-256 hash of the input
 */
export default function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}
