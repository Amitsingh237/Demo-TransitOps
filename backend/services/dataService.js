const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const MOCK_FILE_PATH = path.join(__dirname, '../data/db_mock.json');

// Ensure data folder exists
const ensureDataDir = () => {
  const dir = path.dirname(MOCK_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(MOCK_FILE_PATH)) {
    fs.writeFileSync(MOCK_FILE_PATH, JSON.stringify({
      users: [],
      vehicles: [],
      drivers: [],
      trips: [],
      maintenances: [],
      fuellogs: [],
      expenses: [],
      notifications: [],
      auditlogs: []
    }, null, 2));
  }
};

// Read local mock DB
const readMockDB = () => {
  ensureDataDir();
  try {
    const data = fs.readFileSync(MOCK_FILE_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading mock database file:', err);
    return {};
  }
};

// Write local mock DB
const writeMockDB = (data) => {
  ensureDataDir();
  try {
    fs.writeFileSync(MOCK_FILE_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to mock database file:', err);
  }
};

// Generate a random MongoDB-like hex ID for mock items
const generateId = () => {
  return new mongoose.Types.ObjectId().toString();
};

const DataService = {
  // Helper to get raw mock DB or mongoose model
  getModel: (modelName) => {
    return require(`../models/${modelName}`);
  },

  find: async (modelName, query = {}, options = {}) => {
    if (!global.useLocalMockDB) {
      const Model = DataService.getModel(modelName);
      let dbQuery = Model.find(query);
      if (options.sort) dbQuery = dbQuery.sort(options.sort);
      if (options.populate) dbQuery = dbQuery.populate(options.populate);
      if (options.limit) dbQuery = dbQuery.limit(options.limit);
      return await dbQuery.exec();
    } else {
      const db = readMockDB();
      const collectionKey = modelName.toLowerCase() + 's';
      let items = db[collectionKey] || [];

      // Filter implementation
      items = items.filter(item => {
        for (let key in query) {
          if (query[key] !== undefined) {
            // Support regex
            if (query[key] instanceof RegExp) {
              if (!query[key].test(item[key])) return false;
            }
            // Support object queries (e.g. $ne, $in)
            else if (query[key] && typeof query[key] === 'object') {
              const operator = Object.keys(query[key])[0];
              const value = query[key][operator];
              if (operator === '$ne' && item[key] == value) return false;
              if (operator === '$in' && !value.includes(item[key])) return false;
            } 
            else if (item[key] != query[key]) {
              return false;
            }
          }
        }
        return true;
      });

      // Populate simulation
      if (options.populate) {
        const populateFields = Array.isArray(options.populate) 
          ? options.populate 
          : [options.populate];

        items = items.map(item => {
          const newItem = { ...item };
          populateFields.forEach(fieldConf => {
            const field = typeof fieldConf === 'string' ? fieldConf : fieldConf.path;
            const refModel = field === 'vehicle' ? 'Vehicle' : field === 'driver' ? 'Driver' : null;
            if (refModel && newItem[field]) {
              const refId = newItem[field].toString();
              const refCollection = refModel.toLowerCase() + 's';
              const matchedRef = db[refCollection]?.find(r => r._id === refId);
              if (matchedRef) {
                newItem[field] = matchedRef;
              }
            }
          });
          return newItem;
        });
      }

      // Sort simulation
      if (options.sort) {
        const sortField = Object.keys(options.sort)[0];
        const sortOrder = options.sort[sortField] === -1 || options.sort[sortField] === 'desc' ? -1 : 1;
        items.sort((a, b) => {
          let valA = a[sortField];
          let valB = b[sortField];
          if (typeof valA === 'string') {
            return sortOrder === 1 ? valA.localeCompare(valB) : valB.localeCompare(valA);
          }
          return sortOrder === 1 ? (valA - valB) : (valB - valA);
        });
      }

      if (options.limit) {
        items = items.slice(0, options.limit);
      }

      return items;
    }
  },

  findOne: async (modelName, query = {}, options = {}) => {
    const items = await DataService.find(modelName, query, { ...options, limit: 1 });
    return items.length > 0 ? items[0] : null;
  },

  findById: async (modelName, id, options = {}) => {
    if (!id) return null;
    return await DataService.findOne(modelName, { _id: id.toString() }, options);
  },

  create: async (modelName, docData) => {
    if (!global.useLocalMockDB) {
      const Model = DataService.getModel(modelName);
      const newDoc = new Model(docData);
      return await newDoc.save();
    } else {
      const db = readMockDB();
      const collectionKey = modelName.toLowerCase() + 's';
      if (!db[collectionKey]) db[collectionKey] = [];

      const newDoc = {
        _id: generateId(),
        ...docData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db[collectionKey].push(newDoc);
      writeMockDB(db);
      return newDoc;
    }
  },

  findByIdAndUpdate: async (modelName, id, updateData, options = { new: true }) => {
    if (!global.useLocalMockDB) {
      const Model = DataService.getModel(modelName);
      return await Model.findByIdAndUpdate(id, updateData, options).exec();
    } else {
      const db = readMockDB();
      const collectionKey = modelName.toLowerCase() + 's';
      const index = db[collectionKey]?.findIndex(item => item._id === id.toString());
      if (index === -1 || index === undefined) return null;

      // Extract raw updates (strip Mongoose modifiers if present)
      let actualUpdates = { ...updateData };
      if (updateData.$set) actualUpdates = { ...actualUpdates, ...updateData.$set };
      delete actualUpdates.$set;
      delete actualUpdates.$push; // Handle push simply if we don't need heavy Mongo logic

      db[collectionKey][index] = {
        ...db[collectionKey][index],
        ...actualUpdates,
        updatedAt: new Date().toISOString()
      };

      writeMockDB(db);
      return db[collectionKey][index];
    }
  },

  findByIdAndDelete: async (modelName, id) => {
    if (!global.useLocalMockDB) {
      const Model = DataService.getModel(modelName);
      return await Model.findByIdAndDelete(id).exec();
    } else {
      const db = readMockDB();
      const collectionKey = modelName.toLowerCase() + 's';
      const index = db[collectionKey]?.findIndex(item => item._id === id.toString());
      if (index === -1 || index === undefined) return null;

      const deletedItem = db[collectionKey].splice(index, 1)[0];
      writeMockDB(db);
      return deletedItem;
    }
  },

  countDocuments: async (modelName, query = {}) => {
    if (!global.useLocalMockDB) {
      const Model = DataService.getModel(modelName);
      return await Model.countDocuments(query).exec();
    } else {
      const items = await DataService.find(modelName, query);
      return items.length;
    }
  }
};

module.exports = DataService;
