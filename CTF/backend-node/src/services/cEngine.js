const { execFile } = require('child_process');
const path = require('path');

const ENGINE = path.resolve(process.env.C_ENGINE_PATH || '../backend-c/ctf_engine');

function callEngine(args) {
  return new Promise((resolve, reject) => {
    execFile(ENGINE, args, { timeout: 5000 }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      try {
        resolve(JSON.parse(stdout.trim()));
      } catch {
        reject(new Error('Engine returned invalid JSON: ' + stdout));
      }
    });
  });
}

module.exports = {
  submitFlag:    (playerId, challengeId, flag) =>
    callEngine(['submit', String(playerId), String(challengeId), flag]),

  getPlayer:     (playerId) =>
    callEngine(['getplayer', String(playerId)]),

  getChallenge:  (challengeId) =>
    callEngine(['getchallenge', String(challengeId)]),

  getBalance:    (playerId) =>
    callEngine(['balance', String(playerId)]),

  spendTokens:   (playerId, amount) =>
    callEngine(['spendtoken', String(playerId), String(amount)]),
};