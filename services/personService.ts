import { Person, PersonCreationAttributes } from "../models/person";

export class PersonService {
  static async getAllPersons() {
    try {
      const persons = await Person.findAll();

      return persons;
    } catch (error) {
      throw new Error(
        "Error fetching persons: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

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

  static async createPerson(personData: PersonCreationAttributes) {
    try {
      const person = await Person.create(personData);

      return person;
    } catch (error) {
      throw new Error(
        "Error creating person: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }

  static async deletePerson(id: string) {
    try {
      const person = await Person.findByPk(id);
      if (!person) {
        throw new Error("Person not found");
      }

      const result = await Person.destroy({ where: { id } });

      return result > 0;
    } catch (error) {
      throw new Error(
        "Error deleting person: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    }
  }
}
