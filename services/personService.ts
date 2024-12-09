import { Person, PersonCreationAttributes } from "../models/person";

export class PersonService {
  // Fetch all persons
  static async getAllPersons() {
    try {
      const persons = await Person.findAll();
      // console.log(persons, "person service");
      return persons;
    } catch (error) {
      throw new Error(
        "Error fetching persons: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Fetch a person by ID
  static async getPersonById(id: string) {
    try {
      const person = await Person.findByPk(id);
      if (!person) {
        throw new Error("Person not found");
      }
      return person;
    } catch (error) {
      throw new Error(
        "Error fetching person by ID: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Create a new person
  static async createPerson(personData: PersonCreationAttributes) {
    try {
      const person = await Person.create(personData);
      // console.log(person, "created person");
      return person;
    } catch (error) {
      throw new Error(
        "Error creating person: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  // Delete a person by ID
  static async deletePerson(id: string) {
    try {
      // Check if the person exists before trying to delete
      const person = await Person.findByPk(id);
      if (!person) {
        throw new Error("Person not found");
      }

      const result = await Person.destroy({ where: { id } });
      // console.log(`Deleted person with ID: ${id}`);
      return result > 0; // Return true if a person was deleted
    } catch (error) {
      throw new Error(
        "Error deleting person: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
}
