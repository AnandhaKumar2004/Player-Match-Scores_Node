const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
app.use(express.json())
const dbpath = path.join(__dirname, 'cricketMatchDetails.db')
let db = null
const intializeDbandServer = async () => {
  try {
    db = await open({
      filename: dbpath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Initiated SuccessFully;')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}
intializeDbandServer()
const playersConvertor = i => {
  return {
    playerId: i.player_id,
    playerName: i.player_name,
  }
}
const matchesConvertor = i => {
  return {
    matchId: i.match_id,
    match: i.match,
    year: i.year,
  }
}
const playerScoreConvertor = playerStats => {
  return {
    playerId: playerStats.playerId,
    playerName: playerStats.playerName,
    totalScore: playerStats.totalScore,
    totalFours: playerStats.totalFours,
    totalSixes: playerStats.totalSixes,
  }
}
//API 1
app.get('/players/', async (request, response) => {
  const getPlayersQuery = `SELECT * FROM player_details;`
  const getPlayersArray = await db.all(getPlayersQuery)
  response.send(getPlayersArray.map(i => playersConvertor(i)))
})

//API 2
app.get('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `SELECT * FROM player_details WHERE player_id=${playerId};`
  const getPlayerArray = await db.get(getPlayerQuery)
  response.send(playersConvertor(getPlayerArray))
})

//API 3
app.put('/players/:playerId/', async (request, response) => {
  const {playerId} = request.params
  const playerDetail = request.body
  const {playerName} = playerDetail
  const updatePlayerQuery = `UPDATE player_details SET player_name='${playerName}' WHERE player_id=${playerId};`
  await db.run(updatePlayerQuery)
  response.send('Player Details Updated')
})

//API 4
app.get('/matches/:matchId/', async (request, response) => {
  const {matchId} = request.params
  const getPlayerQuery = `SELECT * FROM match_details WHERE match_id=${matchId};`
  const getPlayerArray = await db.get(getPlayerQuery)
  response.send(matchesConvertor(getPlayerArray))
})

//API 5
app.get('/players/:playerId/matches', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `SELECT match_details.match_id, match_details.match, match_details.year
    FROM player_match_score
    NATURAL JOIN match_details
    WHERE player_match_score.player_id = ${playerId};
  `
  const getPlayerArray = await db.all(getPlayerQuery)
  response.send(getPlayerArray.map(i => matchesConvertor(i)))
})

//API 6
app.get('/matches/:matchId/players', async (request, response) => {
  const {matchId} = request.params
  const getPlayerQuery = `SELECT 
      player_details.player_id, 
      player_details.player_name 
    FROM 
      player_match_score 
    NATURAL JOIN 
      player_details 
    WHERE 
      player_match_score.match_id = ${matchId};
  `
  const getPlayerArray = await db.all(getPlayerQuery)
  response.send(getPlayerArray.map(i => playersConvertor(i)))
})

//API 7

app.get('/players/:playerId/playerScores/', async (request, response) => {
  const {playerId} = request.params
  const getPlayerQuery = `
    SELECT 
      player_details.player_id AS playerId, 
      player_details.player_name AS playerName, 
      COALESCE(SUM(player_match_score.score), 0) AS totalScore, 
      COALESCE(SUM(player_match_score.fours), 0) AS totalFours, 
      COALESCE(SUM(player_match_score.sixes), 0) AS totalSixes 
    FROM 
      player_details 
    LEFT JOIN 
      player_match_score 
    ON 
      player_details.player_id = player_match_score.player_id 
    WHERE 
      player_details.player_id = ?;
  `

  const playerStats = await db.get(getPlayerQuery, [playerId])

  if (!playerStats || !playerStats.playerId) {
    return response.status(404).send({error: 'Player not found'})
  }

  response.send(playerScoreConvertor(playerStats))
})

module.exports = app
