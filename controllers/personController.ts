import { Request, Response } from "express";
import * as PersonService from "../services/personService";
import { AppError } from "../utils/AppError";

export const getAllPerson = async (req: Request, res: Response) => {
  try {
    const persons = await PersonService.getAllPersons(req.user!.id);

    res.status(200).json(persons);
  } catch (error: unknown) {
    if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: "An unknown error occurred." });
    }
  }
};

export const createPerson = async (req: Request, res: Response) => {
  try {
    const personData = req.body;
    const newPerson = await PersonService.createPerson(personData, req.user!.id);
    res.status(201).json(newPerson);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: "An unknown error occurred." });
    }
  }
};

export const deletePerson = async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await PersonService.deletePerson(id, req.user!.id);
    if (result) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: "Person not found" });
    }
  } catch (error: unknown) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ message: error.message });
    } else if (error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: "An unknown error occurred." });
    }
  }
};
