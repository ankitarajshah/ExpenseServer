import { Person, PersonCreationAttributes } from "../models/person";
import { Transaction } from "../models";
import { AppError } from "../utils/AppError";

export const getAllPersons = async (userId: string) => {
  try {
    const persons = await Person.findAll({ where: { userId } });

    return persons;
  } catch (error) {
    throw new Error(
      "Error fetching persons: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const getPersonById = async (id: string, userId: string) => {
  try {
    const person = await Person.findOne({ where: { id, userId } });
    return person;
  } catch (error) {
    throw new Error(
      "Error fetching person by ID: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const createPerson = async (
  personData: Partial<PersonCreationAttributes>,
  userId: string
) => {
  if (!personData.name) {
    throw new AppError("Name is required to create a person.", 400);
  }

  try {
    // `userId` last in the spread so it always wins over anything a client
    // tried to set in the request body — ownership is server-decided, never
    // client-supplied.
    const person = await Person.create({
      ...personData,
      userId,
    } as PersonCreationAttributes);

    return person;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error creating person: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};

export const deletePerson = async (id: string, userId: string) => {
  try {
    const person = await Person.findOne({ where: { id, userId } });
    if (!person) {
      return false;
    }

    const referencingTransactions = await Transaction.count({
      where: { personId: id, userId },
    });
    if (referencingTransactions > 0) {
      throw new AppError(
        "This person is used by existing transactions and cannot be deleted.",
        400
      );
    }

    const result = await Person.destroy({ where: { id, userId } });

    return result > 0;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new Error(
      "Error deleting person: " +
        (error instanceof Error ? error.message : "Unknown error")
    );
  }
};
