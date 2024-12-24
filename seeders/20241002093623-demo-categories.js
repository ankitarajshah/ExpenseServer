'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
   //   console.log('Inserting Level 1 categories...');
      
      // Generate IDs for Level 1 categories
      const nexusId = uuidv4();
      const familyId = uuidv4();
      const sideBusinessId = uuidv4();

      // Insert Level 1 categories
      await queryInterface.bulkInsert('Categories', [
        { id: nexusId, name: 'Nexus', parentId: null, level: 1, createdAt: new Date(), updatedAt: new Date() },
        { id: familyId, name: 'Family', parentId: null, level: 1, createdAt: new Date(), updatedAt: new Date() },
        { id: sideBusinessId, name: 'Side Business', parentId: null, level: 1, createdAt: new Date(), updatedAt: new Date() },
      ]);

     // console.log('Inserted Level 1 categories.');

      // Insert Level 2 categories under 'Nexus'
      await queryInterface.bulkInsert('Categories', [
        { id: uuidv4(), name: 'Salary', parentId: nexusId, level: 2, createdAt: new Date(), updatedAt: new Date() },
        { id: uuidv4(), name: 'Events', parentId: nexusId, level: 2, createdAt: new Date(), updatedAt: new Date() },
      ]);

      // Insert Level 2 categories under 'Family'
      await queryInterface.bulkInsert('Categories', [
        { id: uuidv4(), name: 'Family Gatherings', parentId: familyId, level: 2, createdAt: new Date(), updatedAt: new Date() },
        { id: uuidv4(), name: 'Vacations', parentId: familyId, level: 2, createdAt: new Date(), updatedAt: new Date() },
      ]);

      // Insert Level 2 categories under 'Side Business'
      await queryInterface.bulkInsert('Categories', [
        { id: uuidv4(), name: 'Freelancing', parentId: sideBusinessId, level: 2, createdAt: new Date(), updatedAt: new Date() },
        { id: uuidv4(), name: 'E-commerce', parentId: sideBusinessId, level: 2, createdAt: new Date(), updatedAt: new Date() },
      ]);

    //  console.log('Inserted Level 2 categories.');

      // Insert Level 3 categories under 'Events'
      const eventsId = (await queryInterface.sequelize.query(
        `SELECT id FROM Categories WHERE name = 'Events'`
      ))[0][0]?.id;

      if (!eventsId) throw new Error('Events ID could not be retrieved.');

      await queryInterface.bulkInsert('Categories', [
        { id: uuidv4(), name: 'Birthday', parentId: eventsId, level: 3, createdAt: new Date(), updatedAt: new Date() },
        { id: uuidv4(), name: 'Match', parentId: eventsId, level: 3, createdAt: new Date(), updatedAt: new Date() },
        { id: uuidv4(), name: 'Festival', parentId: eventsId, level: 3, createdAt: new Date(), updatedAt: new Date() },
      ]);

      //console.log('Inserted Level 3 categories.');

    } catch (error) {
      console.error('Error inserting categories:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('Categories', null, {});
  },
};
