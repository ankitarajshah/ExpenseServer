"use strict";
const { v4: uuidv4 } = require("uuid");

module.exports = {
  async up(queryInterface, Sequelize) {
    // Root categories
    const rootCategories = [
      {
        id: uuidv4(),
        name: "Nexus",
        level: 1,
        parentId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        name: "Family",
        level: 1,
        parentId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        name: "Side Business",
        level: 1,
        parentId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    // Subcategories under Nexus
    const subCategoriesUnderNexus = [
      {
        id: uuidv4(),
        name: "Salary",
        level: 2,
        parentId: rootCategories[0].id, // Parent is Nexus
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        name: "Events",
        level: 2,
        parentId: rootCategories[0].id, // Parent is Nexus
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    // Sub-subcategories under Events
    const subCategoriesUnderEvents = [
      {
        id: uuidv4(),
        name: "Birthday",
        level: 3,
        parentId: subCategoriesUnderNexus[1].id, // Parent is Events
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        name: "Match",
        level: 3,
        parentId: subCategoriesUnderNexus[1].id, // Parent is Events
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        name: "Festival",
        level: 3,
        parentId: subCategoriesUnderNexus[1].id, // Parent is Events
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    // Insert data into the Categories table
    await queryInterface.bulkInsert("Categories", [
      ...rootCategories,
      ...subCategoriesUnderNexus,
      ...subCategoriesUnderEvents,
    ]);
  },

  async down(queryInterface, Sequelize) {
    // Deletes all records from the Categories table
    await queryInterface.bulkDelete("Categories", null, {});
  },
};
