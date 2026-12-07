import { createRequire } from "node:module";
import type * as PmAmmSdkTypes from "@pm-amm/sdk";
import type * as PmAmmMathTypes from "@pm-amm/sdk/math";

const require = createRequire(import.meta.url);

// Use CJS build under Node to avoid @anchor-lang/core ESM named-export issues
export const pmAmmSdk = require("@pm-amm/sdk") as typeof PmAmmSdkTypes;
export const pmAmmMath = require("@pm-amm/sdk/math") as typeof PmAmmMathTypes;
