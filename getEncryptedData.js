require("dotenv").config({ quiet: true });

const fs = require("node:fs/promises");
const path = require("node:path");
const axios = require("axios");
const QRCode = require("qrcode");

const BASE_URL = "https://m.dpmhk.qrbus.me";
const DEFAULT_ORGANIZATION_SYSTEM_ENTITY_ID = 3903132;

function readArg(name, fallback = undefined) {
  const prefix = `--${name}=`;
  const item = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return item ? item.slice(prefix.length) : fallback;
}

function requireValue(name, value) {
  if (!value) {
    throw new Error(`Missing ${name}. Set it in .env or pass it as a CLI option.`);
  }

  return value;
}

function getSetCookieHeaders(response) {
  const header = response.headers["set-cookie"];
  if (!header) {
    return [];
  }

  return Array.isArray(header) ? header : [header];
}

function toCookieHeader(setCookieHeaders) {
  return setCookieHeaders.map((cookie) => cookie.split(";")[0]).join("; ");
}

function createClient() {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      "Content-Type": "application/json",
      Origin: BASE_URL,
      Referer: `${BASE_URL}/`,
      "User-Agent": "Mozilla/5.0",
    },
    validateStatus: () => true,
  });
}

async function signIn(client, { organizationSystemEntityId, login, password }) {
  const response = await client.post("/api/auth/signIn", {
    organizationSystemEntityId,
    login,
    password,
    stayLoggedIn: false,
  });

  if (response.status !== 200 || !response.data?.success) {
    throw new Error(
      `Sign-in failed (${response.status}): ${JSON.stringify(response.data)}`
    );
  }

  const cookie = toCookieHeader(getSetCookieHeaders(response));
  if (!cookie.includes("connect.sid=")) {
    throw new Error("Sign-in succeeded, but the server did not return connect.sid.");
  }

  return {
    cookie,
    user: response.data.wertyzUser,
  };
}

async function encryptCardData(client, { organizationSystemEntityId, cardSnr, cookie }) {
  const response = await client.post(
    "/api/rest/publiccards/encryptCardData",
    {
      organizationSystemEntityId,
      cardSnr,
    },
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  if (response.status !== 200 || !response.data?.success) {
    throw new Error(
      `encryptCardData failed (${response.status}): ${JSON.stringify(response.data)}`
    );
  }

  return response.data.data;
}

async function writeQrFile(data, outputPath) {
  const ext = path.extname(outputPath).toLowerCase();

  if (ext === ".svg") {
    const svg = await QRCode.toString(data, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 0,
    });
    await fs.writeFile(outputPath, svg, "utf8");
    return;
  }

  await QRCode.toFile(outputPath, data, {
    errorCorrectionLevel: "M",
    margin: 0,
    width: 512,
  });
}

async function main() {
  const organizationSystemEntityId = Number(
    readArg(
      "org",
      process.env.QRBUS_ORGANIZATION_SYSTEM_ENTITY_ID ||
        DEFAULT_ORGANIZATION_SYSTEM_ENTITY_ID
    )
  );
  const login = requireValue("QRBUS_LOGIN", readArg("login", process.env.QRBUS_LOGIN));
  const password = requireValue(
    "QRBUS_PASSWORD",
    readArg("password", process.env.QRBUS_PASSWORD)
  );
  const cardSnr = requireValue(
    "QRBUS_CARD_SNR",
    readArg("card", process.env.QRBUS_CARD_SNR)
  );
  const output = readArg("out", process.env.QRBUS_OUTPUT || "qrbus.svg");

  const client = createClient();
  const { cookie, user } = await signIn(client, {
    organizationSystemEntityId,
    login,
    password,
  });
  const encryptedData = await encryptCardData(client, {
    organizationSystemEntityId,
    cardSnr,
    cookie,
  });

  await writeQrFile(encryptedData, output);

  console.log(`Signed in as: ${user?.login || login}`);
  console.log(`Card SNR: ${cardSnr}`);
  console.log(`Encrypted QR payload: ${encryptedData}`);
  console.log(`QR saved to: ${output}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
