// src/helpers/number.helper.js

const clean = (v) =>
  v === undefined || v === null || v === ""
    ? 0
    : Number(String(v).replace(/,/g, ""));

module.exports = {
  clean
};
