import { Request, Response } from "express";
import { PersonService } from "../services/personService";

export class PersonController {
  // Get all persons
  static async getAllPerson(req: Request, res: Response) {
    try {
      const persons = await PersonService.getAllPersons(); // Invoke the function
      // console.log(persons, "person");
      res.status(200).json(persons);
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }

  // Create a new person
  static async createPerson(req: Request, res: Response) {
    try {
      const personData = req.body;
      const newPerson = await PersonService.createPerson(personData);
      res.status(201).json(newPerson);
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }

  // Delete a person by ID
  static async deletePerson(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const result = await PersonService.deletePerson(id);
      if (result) {
        res.status(204).send(); // Send 204 No Content on success
      } else {
        res.status(404).json({ message: "Person not found" }); // Correctly send 404 status
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "An unknown error occurred." });
      }
    }
  }
}
