import { Router } from 'express'
import { getDb, saveDb } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

// Interest keyword to route type mapping
const INTEREST_ROUTE_MAP = {
  history: ['历史文化', '古镇水乡'],
  culture: ['历史文化', '博物馆与展馆', '古镇水乡'],
  nature: ['自然公园', '风景名胜与休闲度假'],
  photography: ['风景名胜与休闲度假', '现代地标', '自然公园'],
  food: ['古镇水乡', '现代地标'],
  family: ['主题乐园', '动植物园与水族馆'],
  religion: ['历史文化'],
  architecture: ['历史文化', '现代地标', '博物馆与展馆'],
  shopping: ['现代地标', '古镇水乡'],
  adventure: ['主题乐园', '自然公园'],
  art: ['博物馆与展馆', '历史文化'],
  relax: ['自然公园', '风景名胜与休闲度假', '古镇水乡'],
}

const INTEREST_SPOT_KEYWORDS = {
  history: ['寺','庙','宫','塔','陵','墓','遗址','古','文化','历史','传统','朝代','宋代','明代','清代','唐代'],
  culture: ['博物馆','展览','文化','艺术','书院','园林','故居'],
  nature: ['山','湖','河','瀑布','森林','湿地','公园','植物','花香','自然'],
  photography: ['塔','桥','夜景','日出','日落','花','湖','全景','最高'],
  food: ['美食','小吃','特产','餐厅','夜市','街','味道'],
  family: ['乐园','动物','表演','儿童','亲子','海洋','科技馆','水族馆'],
  religion: ['佛','寺','庙','禅','经','观音','大佛','菩萨'],
  architecture: ['建筑','设计','楼','阁','宫','殿','园','桥','塔'],
  adventure: ['漂流','过山车','蹦极','水上','漂流','探险','极限'],
  art: ['画','书法','雕塑','艺术','博物馆','收藏','展览','鉴赏'],
  relax: ['温泉','度假','休闲','散步','慢','静','清幽','花园'],
}

/**
 * Learn user interests from chat history
 */
function learnInterestsFromHistory(chatHistory) {
  const interestScores = {};
  
  chatHistory.forEach(msg => {
    if (msg.role !== 'user') return;
    const text = msg.content || '';
    
    for (const [interest, keywords] of Object.entries(INTEREST_SPOT_KEYWORDS)) {
      keywords.forEach(kw => {
        if (text.includes(kw)) {
          interestScores[interest] = (interestScores[interest] || 0) + 1;
        }
      });
    }
  });
  
  // Sort by score
  return Object.entries(interestScores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([interest]) => interest);
}

router.post('/', authMiddleware, async (req, res) => {
  const db = await getDb();
  let interests = [];

  // 1. Get explicit user preferences
  const userStmt = db.prepare('SELECT preferences FROM users WHERE id = ?');
  userStmt.bind([req.user.id]);
  if (userStmt.step()) {
    const row = userStmt.getAsObject();
    const prefs = JSON.parse(row.preferences || '{}');
    interests = prefs.interests || [];
  }
  userStmt.free();

  // 2. Learn from chat history if no explicit preferences
  if (interests.length === 0) {
    const histStmt = db.prepare('SELECT role, content FROM chat_messages WHERE session_id IN (SELECT id FROM chat_sessions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 3) ORDER BY created_at DESC LIMIT 20');
    histStmt.bind([req.user.id]);
    const history = [];
    while (histStmt.step()) history.push(histStmt.getAsObject());
    histStmt.free();
    interests = learnInterestsFromHistory(history);
  }

  if (interests.length === 0) {
    interests = ['culture', 'history']; // Default
  }

  // 3. Recommend routes based on interests
  const routeTypes = [];
  for (const interest of interests) {
    const types = INTEREST_ROUTE_MAP[interest] || [];
    routeTypes.push(...types);
  }
  const uniqueTypes = [...new Set(routeTypes)];

  // Query routes matching interest types
  const placeholders = uniqueTypes.map(() => '?').join(',');
  let routes = [];
  if (uniqueTypes.length > 0) {
    const stmt = db.prepare(`SELECT * FROM tour_routes WHERE type IN (${placeholders}) LIMIT 6`);
    stmt.bind(uniqueTypes);
    while (stmt.step()) routes.push(stmt.getAsObject());
    stmt.free();
  }

  // 4. Recommend spots based on interests
  const spotKeywords = [];
  for (const interest of interests) {
    const kws = INTEREST_SPOT_KEYWORDS[interest] || [];
    spotKeywords.push(...kws.slice(0, 4));
  }

  let spots = [];
  if (spotKeywords.length > 0) {
    const spotConditions = spotKeywords.map(() => `(name LIKE '%' || ? || '%' OR description LIKE '%' || ? || '%')`).join(' OR ');
    const spotParams = spotKeywords.flatMap(k => [k, k]);
    const stmt = db.prepare(`SELECT * FROM spots WHERE ${spotConditions} LIMIT 8`);
    stmt.bind(spotParams);
    while (stmt.step()) spots.push(stmt.getAsObject());
    stmt.free();
  }

  res.json({
    interests,
    routes,
    spots,
    routeTypes: uniqueTypes
  });
})

export default router
