'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      console.log('Inserting Level 1 categories...');
      // Inserting Level 1 categories (top-level categories)
      const nexus = await queryInterface.bulkInsert('Categories', [{
        id: uuidv4(),
        name: 'Nexus',
        parentId: null,
        level: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], { returning: true });

      const family = await queryInterface.bulkInsert('Categories', [{
        id: uuidv4(),
        name: 'Family',
        parentId: null,
        level: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], { returning: true });

      const sideBusiness = await queryInterface.bulkInsert('Categories', [{
        id: uuidv4(),
        name: 'Side Business',
        parentId: null,
        level: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      }], { returning: true });

      console.log('Inserted Level 1 categories:', nexus, family, sideBusiness);

      // Check if all Level 1 insertions were successful
      if (!nexus || !family || !sideBusiness) {
        throw new Error('One of the level 1 category insertions failed.');
      }

      // Create Level 2 categories under 'Nexus'
      const nexusId = nexus[0].id;
      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Salary',
          parentId: nexusId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Events',
          parentId: nexusId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Create Level 2 categories under 'Family'
      const familyId = family[0].id;
      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Family Gatherings',
          parentId: familyId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Vacations',
          parentId: familyId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Create Level 2 categories under 'Side Business'
      const sideBusinessId = sideBusiness[0].id;
      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Freelancing',
          parentId: sideBusinessId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'E-commerce',
          parentId: sideBusinessId,
          level: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Create Level 3 categories under 'Events'
      const eventsId = (await queryInterface.sequelize.query(
        `SELECT id FROM Categories WHERE name = 'Events'`
      ))[0][0]?.id;

      if (!eventsId) {
        throw new Error('Events ID could not be retrieved.');
      }

      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Birthday',
          parentId: eventsId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Match',
          parentId: eventsId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Festival',
          parentId: eventsId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Create Level 3 categories under 'Family Gatherings'
      const familyGatheringsId = (await queryInterface.sequelize.query(
        `SELECT id FROM Categories WHERE name = 'Family Gatherings'`
      ))[0][0]?.id;

      if (!familyGatheringsId) {
        throw new Error('Family Gatherings ID could not be retrieved.');
      }

      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Reunions',
          parentId: familyGatheringsId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Picnics',
          parentId: familyGatheringsId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      // Create Level 3 categories under 'Freelancing'
      const freelancingId = (await queryInterface.sequelize.query(
        `SELECT id FROM Categories WHERE name = 'Freelancing'`
      ))[0][0]?.id;

      if (!freelancingId) {
        throw new Error('Freelancing ID could not be retrieved.');
      }

      await queryInterface.bulkInsert('Categories', [
        {
          id: uuidv4(),
          name: 'Graphic Design',
          parentId: freelancingId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          name: 'Writing',
          parentId: freelancingId,
          level: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      console.log('All categories inserted successfully.');
    } catch (error) {
      console.error('Error inserting categories:', error);
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('Categories', null, {});
  },
};
