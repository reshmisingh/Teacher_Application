// module.exports = {
//   HOST: "auth-db546.hstgr.io",
//   USER: "u158165289_office",
//   PASSWORD: "Aayush@9",
//   DB: "u158165289_office",
//   dialect: "mysql",
//   pool: {
//     max: 5,
//     min: 0,
//     acquire: 30000,
//     idle: 10000
//   }
// };
module.exports = {
  HOST: "localhost",
  USER: "root",
  PASSWORD: "root",
  DB: "u739465519_testingnew",
  dialect: "mysql",
  port: 3306,   // <-- add this explicitly
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
};