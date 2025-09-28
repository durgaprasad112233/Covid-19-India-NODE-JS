const express = require('express')
const path = require('path')

const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'covid19India.db')

let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

const convertStateTableToObject = dbObject => {
  return {
    stateId: dbObject.state_id,
    stateName: dbObject.state_name,
    population: dbObject.population,
  }
}

const convertDistrictTableToObject = dbObject => {
  return {
    districtId: dbObject.district_id,
    districtName: dbObject.district_name,
    stateId: dbObject.state_id,
    cases: dbObject.cases,
    cured: dbObject.cured,
    active: dbObject.active,
    deaths: dbObject.deaths,
  }
}

//API 1
app.get('/states/', async (request, response) => {
  const getStatesQuery = `
SELECT * FROM state ORDER BY state_id;`
  const stateArray = await db.all(getStatesQuery)
  response.send(
    stateArray.map(eachState => convertStateTableToObject(eachState)),
  )
})

// API 2
app.get('/states/:stateId/', async (request, response) => {
  const {stateId} = request.params
  const getStateIdQuery = `
  SELECT * FROM state WHERE state_id = ${stateId};`
  const idArray = await db.get(getStateIdQuery)
  response.send(convertStateTableToObject(idArray))
})

//API 3
app.post('/districts/', async (request, response) => {
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const postDistrictQuery = `
  INSERT INTO district ( district_name, state_id, cases, cured, active, deaths) VALUES 
  ('${districtName}', ${stateId}, ${cases}, ${cured}, ${active}, ${deaths} );`
  await db.run(postDistrictQuery)
  response.send('District Successfully Added')
})

//API 4
app.get('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const getDistrictIdQuery = `
  SELECT * FROM district WHERE district_id = ${districtId};`
  const idDisArray = await db.get(getDistrictIdQuery)
  response.send(convertDistrictTableToObject(idDisArray))
})

//API 5
app.delete('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const deleteDistQuery = `
  DELETE FROM district WHERE district_id = ${districtId};`
  await db.run(deleteDistQuery)
  response.send('District Removed')
})

//API 6
app.put('/districts/:districtId/', async (request, response) => {
  const {districtId} = request.params
  const {districtName, stateId, cases, cured, active, deaths} = request.body
  const updateDistrictQuery = `
  UPDATE district SET district_name = '${districtName}',
  state_id = ${stateId},
  cases = ${cases},
  cured = ${cured},
  active = ${active},
  deaths = ${deaths}
  WHERE district_id = ${districtId};`
  await db.run(updateDistrictQuery)
  response.send('District Details Updated')
})

//API 7
app.get('/states/:stateId/stats/', async (request, response) => {
  const {stateId} = request.params
  const getDisStateQuery = `
  SELECT SUM(cases) AS totalCases,
  SUM(cured) AS totalCured,
  SUM(active) AS totalActive,
  SUM(deaths) AS totalDeaths
  FROM district WHERE state_id = ${stateId};`
  const stateSumArray = await db.get(getDisStateQuery)
  response.send(stateSumArray)
})

//API 8
app.get('/districts/:districtId/details/', async (request, response) => {
  const {districtId} = request.params
  const getDistrictDetailsQuery = `
  SELECT state_id FROM district WHERE district_id = ${districtId};`
  const getResponse = await db.get(getDistrictDetailsQuery)

  const getSateNameQuery = `
  SELECT state_name AS stateName FROM state WHERE state_id = ${getResponse.state_id};`
  const nameResponse = await db.get(getSateNameQuery)
  response.send(nameResponse)
})

module.exports = app
