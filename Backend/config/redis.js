
const { createClient } = require("redis");

const redisClient = createClient({
  url: process.env.REDIS_URL,
});

redisClient.on("error", (error) => {
  console.error("Redis Error:", error);
});

async function connectRedis() {
  try {
    await redisClient.connect();
    console.log("Redis berhasil terhubung!");
  } catch (error) {
    console.error("Koneksi Redis gagal:", error.message);
    throw error;
  }
}

module.exports = {
  redisClient,
  connectRedis,
};
